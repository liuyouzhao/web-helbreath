#!/bin/bash
# Database Migration Script
# Similar to Flyway migrate - runs all pending SQL migration files in order

set -e

# Default values
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-helbeathe}"
DB_USER="${DB_USER:-postgres}"
DB_PASSWORD="${DB_PASSWORD:-postgres}"
CONTAINER="${CONTAINER:-timescaledb-primary}"

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MIGRATIONS_DIR="$SCRIPT_DIR/migrations"

# Ensure migrations directory exists
mkdir -p "$MIGRATIONS_DIR"

# Function to execute SQL
execute_sql() {
    local sql="$1"
    local temp_file=$(mktemp)
    echo "$sql" > "$temp_file"
    
    docker-compose exec -T "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" < "$temp_file"
    local exit_code=$?
    
    rm -f "$temp_file"
    return $exit_code
}

# Function to check if migration table exists
check_migration_table() {
    local sql="SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'schema_migrations'
    );"
    
    local result=$(execute_sql "$sql" 2>&1)
    echo "$result" | grep -q "t\|true\|1"
}

# Function to get executed migrations
get_executed_migrations() {
    local sql="SELECT version FROM schema_migrations ORDER BY version;"
    local result=$(execute_sql "$sql" 2>&1)
    
    echo "$result" | grep -E "^\s*v[0-9]" | awk '{print $1}' | tr -d ' '
}

# Function to record migration execution
record_migration() {
    local version="$1"
    local description="$2"
    local execution_time_ms="$3"
    
    local sql="INSERT INTO schema_migrations (version, description, execution_time_ms)
VALUES ('$version', '$description', $execution_time_ms)
ON CONFLICT (version) DO NOTHING;"
    
    execute_sql "$sql" > /dev/null
}

# Function to execute a migration file
execute_migration() {
    local file_path="$1"
    local version="$2"
    local file_name=$(basename "$file_path")
    
    echo -e "${CYAN}Executing migration: $file_name${NC}"
    
    local start_time=$(date +%s%N)
    
    # Read file content
    local content=$(cat "$file_path")
    
    # Wrap in transaction
    local wrapped_sql="BEGIN;
$content
COMMIT;"
    
    if execute_sql "$wrapped_sql" > /dev/null 2>&1; then
        local end_time=$(date +%s%N)
        local execution_time_ms=$(( (end_time - start_time) / 1000000 ))
        
        # Extract description from filename
        local description=$(echo "$file_name" | sed 's/^v[0-9]*_//' | sed 's/\.sql$//' | sed 's/_/ /g')
        
        record_migration "$version" "$description" "$execution_time_ms"
        
        echo -e "${GREEN}✓ Migration $file_name completed in ${execution_time_ms}ms${NC}"
        return 0
    else
        echo -e "${RED}✗ Migration $file_name failed${NC}"
        return 1
    fi
}

# Main migration logic
echo -e "${CYAN}==========================================${NC}"
echo -e "${CYAN}Database Migration Tool${NC}"
echo -e "${CYAN}==========================================${NC}"
echo -e "${CYAN}Database: $DB_NAME${NC}"
echo -e "${CYAN}Container: $CONTAINER${NC}"
echo ""

# Check if migration table exists, create if not
if ! check_migration_table; then
    echo -e "${CYAN}Creating migration tracking table...${NC}"
    if [ -f "$MIGRATIONS_DIR/schema_migrations.sql" ]; then
        execute_sql "$(cat "$MIGRATIONS_DIR/schema_migrations.sql")" > /dev/null
        echo -e "${GREEN}Migration tracking table created${NC}"
    else
        echo -e "${RED}Error: schema_migrations.sql not found${NC}"
        exit 1
    fi
fi

# Get executed migrations
echo -e "${CYAN}Checking executed migrations...${NC}"
executed_migrations=$(get_executed_migrations)
executed_count=$(echo "$executed_migrations" | grep -c . || echo "0")
echo -e "${CYAN}Found $executed_count executed migrations${NC}"

# Find all migration files
echo -e "${CYAN}Scanning for migration files...${NC}"
migration_files=$(find "$MIGRATIONS_DIR" -name "v*.sql" -type f ! -name "schema_migrations.sql" | sort -V)

if [ -z "$migration_files" ]; then
    echo -e "${YELLOW}No migration files found in $MIGRATIONS_DIR${NC}"
    exit 0
fi

migration_count=$(echo "$migration_files" | grep -c . || echo "0")
echo -e "${CYAN}Found $migration_count migration file(s)${NC}"

# Filter pending migrations
pending_migrations=""
pending_count=0

while IFS= read -r file; do
    version=$(basename "$file" .sql)
    if ! echo "$executed_migrations" | grep -q "^$version$"; then
        pending_migrations="$pending_migrations$file"$'\n'
        pending_count=$((pending_count + 1))
    else
        echo -e "${CYAN}  Skipping already executed: $(basename "$file")${NC}"
    fi
done <<< "$migration_files"

if [ $pending_count -eq 0 ]; then
    echo -e "${GREEN}✓ No pending migrations. Database is up to date.${NC}"
    exit 0
fi

echo ""
echo -e "${CYAN}Pending migrations: $pending_count${NC}"
echo "$pending_migrations" | while IFS= read -r file; do
    [ -n "$file" ] && echo -e "${CYAN}  - $(basename "$file")${NC}"
done
echo ""

# Execute pending migrations
success_count=0
fail_count=0

while IFS= read -r file; do
    [ -z "$file" ] && continue
    
    version=$(basename "$file" .sql)
    if execute_migration "$file" "$version"; then
        success_count=$((success_count + 1))
    else
        fail_count=$((fail_count + 1))
        echo -e "${RED}Migration failed. Stopping execution.${NC}"
        break
    fi
done <<< "$pending_migrations"

echo ""
echo -e "${CYAN}==========================================${NC}"
echo -e "${CYAN}Migration Summary${NC}"
echo -e "${CYAN}==========================================${NC}"
echo -e "${GREEN}Successful: $success_count${NC}"
if [ $fail_count -gt 0 ]; then
    echo -e "${RED}Failed: $fail_count${NC}"
fi
echo ""

if [ $fail_count -eq 0 ]; then
    echo -e "${GREEN}✓ All migrations completed successfully!${NC}"
    exit 0
else
    echo -e "${RED}✗ Migration failed. Please check the errors above.${NC}"
    exit 1
fi

