# Microsoft 365 Message Center Connector - App Registration Script
# This script creates an Azure AD application registration with the required permissions
# for the Message Center Connector to access Microsoft Graph API
#
# Required Permissions:
# - ServiceMessage.Read.All: Read service announcements and message center data
# - ExternalConnection.ReadWrite.OwnedBy: Create and manage external connections
# - ExternalItem.ReadWrite.OwnedBy: Create and manage external items
#
# Prerequisites:
# - PowerShell with Microsoft.Entra module
# - Global Administrator or Application Administrator role
# - Permission to grant admin consent

# Check if Microsoft.Entra module is installed
$moduleName = "Microsoft.Entra"
$module = Get-Module -ListAvailable -Name $moduleName -ErrorAction SilentlyContinue

if (-not $module) {
    Write-Host "Required module '$moduleName' is not installed. Installing now..." -ForegroundColor Yellow
    try {
        Install-Module -Name $moduleName -Scope CurrentUser -Force -AllowClobber -ErrorAction Stop
        Write-Host "Successfully installed module '$moduleName'." -ForegroundColor Green
    }
    catch {
        Write-Error "Failed to install module '$moduleName': $_"
        Exit 1
    }
}
else {
    Write-Host "Module '$moduleName' is already installed." -ForegroundColor Green
}

# Connect to Entra with required scopes
try {
    Connect-Entra -Scopes 'Application.ReadWrite.All', 'DelegatedPermissionGrant.ReadWrite.All' -NoWelcome -ErrorAction Stop
}
catch {
    Write-Error "Failed to connect to Entra: $_"
    Write-Host "Make sure you have the Microsoft.Graph.Applications module and you are authorized to create app registrations." -ForegroundColor Yellow
    Exit 1
}
# Define application name and redirect URI
$appName = "MessageCenterConnector-reg"
$redirectUri = 'https://teams.microsoft.com/api/platform/v1.0/oAuthRedirect'

# check if the application already exists
$existingApp = Get-EntraApplication -Filter "DisplayName eq '$appName'" -ErrorAction SilentlyContinue   
if ($existingApp) {
    Write-Host "Application $appName already exists with ID: "  -NoNewline
    Write-Host "$($existingApp.AppId)" -ForegroundColor Yellow
    Exit 0
} else {
    Write-Host "Creating new application registration..."
}

# Define application permissions and Graph API ID
$applicationPermissions = @(
    'ServiceMessage.Read.All',
    'ExternalConnection.ReadWrite.OwnedBy',
    'ExternalItem.ReadWrite.OwnedBy'
)
$graphApiId = '00000003-0000-0000-c000-000000000000'


$web = @{
    redirectUris = @("https://teams.microsoft.com/api/platform/v1.0/oAuthRedirect")
}

# Create a new application
$app = New-EntraApplication -DisplayName $appName -Web $web 

# Create a service principal for the application
$servicePrincipal = New-EntraServicePrincipal -AppId $app.AppId

# Get Graph service principal
$graphServicePrincipal = Get-EntraServicePrincipal -Filter "AppId eq '$graphApiId'"

# Create resource access objects for application permissions
$resourceAccessList = @()
foreach ($permission in $applicationPermissions) {
    $resourceAccess = New-Object Microsoft.Open.MSGraph.Model.ResourceAccess
    $resourceAccess.Id = ((Get-EntraServicePrincipal -ServicePrincipalId $graphServicePrincipal.Id).AppRoles | Where-Object { $_.Value -eq $permission }).Id
    $resourceAccess.Type = 'Role'  # 'Role' for application permissions
    $resourceAccessList += $resourceAccess
}

# Create required resource access object
$requiredResourceAccess = New-Object Microsoft.Open.MSGraph.Model.RequiredResourceAccess
$requiredResourceAccess.ResourceAppId = $graphApiId
$requiredResourceAccess.ResourceAccess = $resourceAccessList

# Set application required resource access
Set-EntraApplication -ApplicationId $app.Id -RequiredResourceAccess $requiredResourceAccess

# Allow public client flows (not needed for connector but keeping for compatibility)
# Set-EntraApplication -ApplicationId $app.Id -IsFallbackPublicClient $true

# Set service principal parameters
Set-EntraServicePrincipal -ServicePrincipalId $servicePrincipal.Id -AppRoleAssignmentRequired $false

# Grant application permissions (admin consent required)
Write-Host "Granting admin consent for application permissions..." -ForegroundColor Yellow
foreach ($permission in $applicationPermissions) {
    $appRole = ($graphServicePrincipal.AppRoles | Where-Object { $_.Value -eq $permission })
    if ($appRole) {
        try {
            New-EntraServicePrincipalAppRoleAssignment -ServicePrincipalId $servicePrincipal.Id -PrincipalId $servicePrincipal.Id -ResourceId $graphServicePrincipal.Id -Id $appRole.Id
            Write-Host "✓ Granted $permission" -ForegroundColor Green
        } catch {
            Write-Host "⚠ Failed to grant $permission : $_" -ForegroundColor Red
            Write-Host "  You may need to grant admin consent manually in the Azure portal." -ForegroundColor Yellow
        }
    }
}

# Create secret for the application
$secret = New-EntraApplicationPasswordCredential -ApplicationId $app.Id -CustomKeyIdentifier  "MessageCenterConnectorSecret" -EndDate (Get-Date).AddYears(1)

# Output app id, app secret, and tenant ID
$appDetails = @{
    clientId = $app.AppId
    tenantId = (Get-EntraTenantDetail).Id
    clientSecret = $secret.SecretText
    appName= $appName
    permissions = $applicationPermissions
}

# Output the application and service principal details
Write-Host "Application created successfully" -ForegroundColor Green
Write-Host "=== Application Details ===" -ForegroundColor Cyan
$appDetailsJson= $appDetails | ConvertTo-Json 
Write-Host $appDetailsJson

Write-Host "`n=== Next Steps ===" -ForegroundColor Cyan
Write-Host "1. If admin consent failed above, manually grant admin consent in Azure portal:" -ForegroundColor Yellow
Write-Host "   https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/~/CallAnAPI/appId/$($app.AppId)" -ForegroundColor Yellow
Write-Host "2. Ensure your user has 'Message Center Reader' role or higher in Microsoft 365 Admin Center" -ForegroundColor Yellow
Write-Host "3. Use the clientId and clientSecret in your connector configuration" -ForegroundColor Yellow