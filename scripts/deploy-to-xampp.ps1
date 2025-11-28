# Deploy project to XAMPP htdocs
# Usage: run this script from an elevated PowerShell prompt
# It copies the current project folder into C:\xampp\htdocs\cupet-ph using robocopy.

$source = "C:\Users\shiro\OneDrive\Documents\Database Projects\Pet Adoption Website"
$dest = "C:\xampp\htdocs\cupet-ph"

Write-Host "Creating destination: $dest"
New-Item -ItemType Directory -Force -Path $dest | Out-Null

Write-Host "Copying files from:`n  $source`n to:`n  $dest"
# Use robocopy to mirror files (subfolders included). Adjust options if you need to exclude files.
robocopy "$source" "$dest" /E /COPY:DAT /R:3 /W:5 /NFL /NDL /NJH /NJS

if ($LASTEXITCODE -le 3) {
    Write-Host "Files copied successfully. Robocopy exit code: $LASTEXITCODE"
    Write-Host "Open http://localhost/cupet-ph/ after starting Apache & MySQL in XAMPP."
    exit 0
} else {
    Write-Host "Robocopy reported errors. Exit code: $LASTEXITCODE" -ForegroundColor Red
    exit $LASTEXITCODE
}
