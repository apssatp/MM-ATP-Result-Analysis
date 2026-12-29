$ErrorActionPreference = 'Stop'
$taskName = 'Mission March Dashboard Sync'
Set-Location -LiteralPath $PSScriptRoot
if (!(Test-Path -LiteralPath '.local/sheet-id')) { throw 'Set up .local/sheet-id in this workspace first.' }
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) { throw 'Dashboard task already exists.' }
$action = New-ScheduledTaskAction -Execute (Get-Command node.exe).Source -Argument 'sync-sheet.cjs --publish' -WorkingDirectory $PSScriptRoot
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(5) -RepetitionInterval (New-TimeSpan -Minutes 5)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 4)
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'Read School Master and Master. Update local preview and publish approved district dashboard summaries when they change.'
Start-ScheduledTask -TaskName $taskName
