# PowerShell script: Start TimescaleDB database

Write-Host "Checking Docker installation..." -ForegroundColor Cyan

# Check if Docker is installed
try {
    $dockerVersion = docker --version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Docker is installed: $dockerVersion" -ForegroundColor Green
    } else {
        throw "Docker not installed"
    }
} catch {
    Write-Host "Docker is not installed or not running" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install Docker Desktop:" -ForegroundColor Yellow
    Write-Host "1. Visit https://www.docker.com/products/docker-desktop/" -ForegroundColor Yellow
    Write-Host "2. Download and install Docker Desktop" -ForegroundColor Yellow
    Write-Host "3. Start Docker Desktop application" -ForegroundColor Yellow
    Write-Host "4. Wait for Docker engine to start" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "For detailed instructions, see: DOCKER_INSTALL.md" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "Checking Docker Compose..." -ForegroundColor Cyan

# Try new version of docker compose (without hyphen)
$useNewCompose = $false
try {
    $composeVersion = docker compose version 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Docker Compose is installed: $composeVersion" -ForegroundColor Green
        $useNewCompose = $true
    } else {
        throw "New compose not found"
    }
} catch {
    # Try old version of docker-compose (with hyphen)
    try {
        $composeVersion = docker-compose --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "Docker Compose is installed (old version): $composeVersion" -ForegroundColor Green
            $useNewCompose = $false
        } else {
            throw "Docker Compose not found"
        }
    } catch {
        Write-Host "Docker Compose not found" -ForegroundColor Red
        Write-Host "Please ensure Docker Desktop is properly installed" -ForegroundColor Yellow
        exit 1
    }
}

Write-Host ""
Write-Host "Starting TimescaleDB containers..." -ForegroundColor Cyan

# Start containers
if ($useNewCompose) {
    docker compose up -d
} else {
    docker-compose up -d
}

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "TimescaleDB containers started successfully" -ForegroundColor Green
    Write-Host ""
    Write-Host "Waiting for database initialization (10-30 seconds)..." -ForegroundColor Yellow
    
    # Wait for database to be ready
    Start-Sleep -Seconds 5
    
    Write-Host ""
    Write-Host "Checking container status..." -ForegroundColor Cyan
    if ($useNewCompose) {
        docker compose ps
    } else {
        docker-compose ps
    }
    
    Write-Host ""
    Write-Host "Database connection info:" -ForegroundColor Green
    Write-Host "  Host: localhost" -ForegroundColor White
    Write-Host "  Port: 5432" -ForegroundColor White
    Write-Host "  Database: helbeathe" -ForegroundColor White
    Write-Host "  Username: postgres" -ForegroundColor White
    Write-Host "  Password: postgres" -ForegroundColor White
    Write-Host ""
    Write-Host "View logs: docker compose logs -f timescaledb-primary" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "Failed to start containers. Please check error messages above." -ForegroundColor Red
    Write-Host ""
    Write-Host "Common issues:" -ForegroundColor Yellow
    Write-Host "1. Make sure Docker Desktop is running" -ForegroundColor Yellow
    Write-Host "2. Check if port 5432 is already in use" -ForegroundColor Yellow
    Write-Host "3. View detailed logs: docker compose logs" -ForegroundColor Yellow
    exit 1
}
