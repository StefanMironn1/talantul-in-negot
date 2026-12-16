@echo off
setlocal
set "IMPECCABLE_HOME=%~dp0..\.impeccable\runtime"
set "IMPECCABLE_LAUNCHER=%~dp0..\.agents\skills\impeccable\scripts\impeccable.cmd"
if not exist "%IMPECCABLE_LAUNCHER%" exit /b 0
call "%IMPECCABLE_LAUNCHER%" hook
