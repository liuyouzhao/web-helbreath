# Database Migration Script
# Similar to Flyway migrate - runs all pending SQL migration files in order

param(
    [string]$DbHost = "localhost",
    [int]$Port = 5432,
    [string]$Database = "helbeathe",
    [string]$User = "postgres",
    [string]$Password = "postgres",
    [string]$Container = "timescaledb-primary"
)

$ErrorActionPreference = "Stop"

# Colors for output
function Write-Success { Write-Host $args -ForegroundColor Green }
function Write-Info { Write-Host $args -ForegroundColor Cyan }
function Write-Warning { Write-Host $args -ForegroundColor Yellow }
function Write-Error { Write-Host $args -ForegroundColor Red }

# Get script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$MigrationsDir = Join-Path $ScriptDir "migrations"

# Ensure migrations directory exists
if (-not (Test-Path $MigrationsDir)) {
    New-Item -ItemType Directory -Path $MigrationsDir -Force | Out-Null
    Write-Info "Created migrations directory: $MigrationsDir"
}

# Function to execute SQL in Docker container
function Invoke-Sql {
    param(
        [string]$Sql,
        [string]$Description = ""
    )
    
    $tempFile = [System.IO.Path]::GetTempFileName()
    try {
        # Write SQL to temp file using .NET method for reliability
        [System.IO.File]::WriteAllText($tempFile, $Sql, [System.Text.Encoding]::UTF8)
        
        # Execute using cmd.exe for better pipe handling
        $cmdArgs = "/c type `"$tempFile`" | docker-compose exec -T $Container psql -U $User -d $Database"
        $process = Start-Process -FilePath "cmd.exe" -ArgumentList $cmdArgs -NoNewWindow -Wait -PassThru -RedirectStandardOutput "$tempFile.out" -RedirectStandardError "$tempFile.err"
        
        # Read output and error
        $stdout = ""
        $stderr = ""
        if (Test-Path "$tempFile.out") {
            $stdout = Get-Content "$tempFile.out" -Raw
            Remove-Item "$tempFile.out" -Force -ErrorAction SilentlyContinue
        }
        if (Test-Path "$tempFile.err") {
            $stderr = Get-Content "$tempFile.err" -Raw
            Remove-Item "$tempFile.err" -Force -ErrorAction SilentlyContinue
        }
        
        $result = if ($stdout) { $stdout } else { $stderr }
        
        # Check exit code and error patterns
        if ($process.ExitCode -ne 0) {
            $errorPatterns = @("ERROR:", "FATAL:", "syntax error")
            $hasError = $false
            foreach ($pattern in $errorPatterns) {
                if ($result -match $pattern) {
                    $hasError = $true
                    break
                }
            }
            if ($hasError) {
                throw "SQL execution failed (exit code $($process.ExitCode)): $result"
            }
        }
        
        return $result
    } catch {
        throw "SQL execution error: $_"
    } finally {
        if (Test-Path $tempFile) {
            Remove-Item $tempFile -Force -ErrorAction SilentlyContinue
        }
    }
}

# Function to check if migration table exists
function Test-MigrationTable {
    $checkSql = @"
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'schema_migrations'
);
"@
    
    $result = Invoke-Sql -Sql $checkSql
    return $result -match "t|true|1"
}

# Function to get executed migrations
function Get-ExecutedMigrations {
    $sql = "SELECT version FROM schema_migrations ORDER BY version;"
    $result = Invoke-Sql -Sql $sql
    
    $versions = @()
    foreach ($line in $result) {
        if ($line -match "^\s*([vV]\d+[^|\s]*)") {
            $versions += $matches[1].Trim()
        }
    }
    
    return $versions
}

# Function to record migration execution
function Record-Migration {
    param(
        [string]$Version,
        [string]$Description,
        [int]$ExecutionTimeMs
    )
    
    $sql = @"
INSERT INTO schema_migrations (version, description, execution_time_ms)
VALUES ('$Version', '$Description', $ExecutionTimeMs)
ON CONFLICT (version) DO NOTHING;
"@
    
    Invoke-Sql -Sql $sql | Out-Null
}

# Function to execute a migration file
function Invoke-Migration {
    param(
        [string]$FilePath,
        [string]$Version
    )
    
    $fileName = Split-Path -Leaf $FilePath
    Write-Info "Executing migration: $fileName"
    
    $startTime = Get-Date
    $content = Get-Content $FilePath -Raw -Encoding UTF8
    
    # Add transaction wrapper
    $wrappedSql = @"
BEGIN;
$content
COMMIT;
"@
    
    try {
        $result = Invoke-Sql -Sql $wrappedSql -Description $fileName
        
        $endTime = Get-Date
        $executionTime = [int](($endTime - $startTime).TotalMilliseconds)
        
        # Extract description from filename (remove .sql extension and version prefix)
        $description = $fileName -replace '^v\d+_', '' -replace '\.sql$', '' -replace '_', ' '
        
        Record-Migration -Version $Version -Description $description -ExecutionTimeMs $executionTime
        
        Write-Success "[OK] Migration $fileName completed in ${executionTime}ms"
        return $true
    } catch {
        Write-Error "[FAIL] Migration $fileName failed: $_"
        return $false
    }
}

# Main migration logic
Write-Info "=========================================="
Write-Info "Database Migration Tool"
Write-Info "=========================================="
Write-Info "Database: $Database"
Write-Info "Container: $Container"
Write-Info ""

# Check if migration table exists, create if not
if (-not (Test-MigrationTable)) {
    Write-Info "Creating migration tracking table..."
    $schemaSql = Get-Content (Join-Path $MigrationsDir "schema_migrations.sql") -Raw -Encoding UTF8
    Invoke-Sql -Sql $schemaSql | Out-Null
    Write-Success "Migration tracking table created"
}

# Get executed migrations
Write-Info "Checking executed migrations..."
$executedMigrations = Get-ExecutedMigrations
Write-Info "Found $($executedMigrations.Count) executed migrations"

# Find all migration files
Write-Info "Scanning for migration files..."
$migrationFiles = Get-ChildItem -Path $MigrationsDir -Filter "v*.sql" | 
    Where-Object { $_.Name -notmatch "^schema_migrations" } |
    Sort-Object { 
        # Extract version number for sorting
        if ($_.Name -match 'v(\d+)') {
            [int]$matches[1]
        } else {
            999999
        }
    }

if ($migrationFiles.Count -eq 0) {
    Write-Warning "No migration files found in $MigrationsDir"
    exit 0
}

Write-Info "Found $($migrationFiles.Count) migration file(s)"

# Filter pending migrations
$pendingMigrations = @()
foreach ($file in $migrationFiles) {
    $version = $file.BaseName
    if ($executedMigrations -notcontains $version) {
        $pendingMigrations += $file
    } else {
        Write-Info "  Skipping already executed: $($file.Name)"
    }
}

if ($pendingMigrations.Count -eq 0) {
    Write-Success "[OK] No pending migrations. Database is up to date."
    exit 0
}

Write-Info ""
Write-Info "Pending migrations: $($pendingMigrations.Count)"
foreach ($file in $pendingMigrations) {
    Write-Info "  - $($file.Name)"
}
Write-Info ""

# Execute pending migrations
$successCount = 0
$failCount = 0

foreach ($file in $pendingMigrations) {
    $version = $file.BaseName
    $success = Invoke-Migration -FilePath $file.FullName -Version $version
    
    if ($success) {
        $successCount++
    } else {
        $failCount++
        Write-Error "Migration failed. Stopping execution."
        break
    }
}

Write-Info ""
Write-Info "=========================================="
Write-Info "Migration Summary"
Write-Info "=========================================="
Write-Success "Successful: $successCount"
if ($failCount -gt 0) {
    Write-Error "Failed: $failCount"
}
Write-Info ""

if ($failCount -eq 0) {
    Write-Success "[OK] All migrations completed successfully!"
    exit 0
} else {
    Write-Error "[FAIL] Migration failed. Please check the errors above."
    exit 1
}

