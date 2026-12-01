; electron-builder's installer runs the old version's uninstaller, which deletes the whole install folder, folders the
; user put in there included: a data dir moved in there was lost on update. Such a folder makes the old uninstaller
; unfindable, so the new version is extracted over the old one and the folder stays where it is.

!include LogicLib.nsh

!ifndef BUILD_UNINSTALLER
  Var oldInstallDir
  Var hasUserFolders
  Var entrySearch
  Var entryName

  ; Electron's own folders are locales and resources; every other folder in there came from the user
  Function findUserFolders
    StrCpy $hasUserFolders 0
    ${If} $oldInstallDir == ""
      Return
    ${EndIf}
    FindFirst $entrySearch $entryName "$oldInstallDir\*.*"
    ${DoWhile} $entryName != ""
      ${If} $entryName != "."
      ${AndIf} $entryName != ".."
      ${AndIf} $entryName != "locales"
      ${AndIf} $entryName != "resources"
      ${AndIf} ${FileExists} "$oldInstallDir\$entryName\*.*"
        StrCpy $hasUserFolders 1
      ${EndIf}
      FindNext $entrySearch $entryName
    ${Loop}
    FindClose $entrySearch
  FunctionEnd
!endif

!macro keepUserFolders ROOT_KEY
  ReadRegStr $oldInstallDir ${ROOT_KEY} "${INSTALL_REGISTRY_KEY}" InstallLocation
  Call findUserFolders
  ${If} $hasUserFolders == 1
    DeleteRegValue ${ROOT_KEY} "${UNINSTALL_REGISTRY_KEY}" UninstallString
  ${EndIf}
!macroend

; both scopes: a per-machine update elevates later, and only the elevated run can write HKLM
!macro customInit
  !insertmacro keepUserFolders HKCU
  !insertmacro keepUserFolders HKLM
  ClearErrors
!macroend
