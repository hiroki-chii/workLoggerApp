use std::{env, io, path::Path, ptr};

use serde::Serialize;
use windows::ApplicationModel::{StartupTask, StartupTaskState};
use windows_sys::Win32::{
    Foundation::{APPMODEL_ERROR_NO_PACKAGE, ERROR_INSUFFICIENT_BUFFER},
    Storage::Packaging::Appx::GetCurrentPackageFullName,
};
use winreg::{
    enums::{HKEY_CURRENT_USER, KEY_QUERY_VALUE, KEY_SET_VALUE},
    RegKey,
};

const RUN_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
// Match the product name used by Tauri's NSIS uninstaller.
const VALUE_NAME: &str = "ゆとリズム";

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum AutostartState {
    Enabled,
    Disabled,
    DisabledByUser,
    DisabledByPolicy,
    EnabledByPolicy,
}

pub async fn autostart(request: Option<bool>) -> io::Result<AutostartState> {
    let mut length = 0;
    match unsafe { GetCurrentPackageFullName(&mut length, ptr::null_mut()) } {
        APPMODEL_ERROR_NO_PACKAGE => registry_autostart(
            &RegKey::predef(HKEY_CURRENT_USER),
            RUN_KEY,
            &env::current_exe()?,
            request,
        ),
        ERROR_INSUFFICIENT_BUFFER => packaged_autostart(request).await,
        code => Err(io::Error::from_raw_os_error(code as i32)),
    }
}

async fn packaged_autostart(request: Option<bool>) -> io::Result<AutostartState> {
    let task = StartupTask::GetAsync(&"YutorhythmStartup".into())?.await?;
    let state = match (request, task.State()?) {
        (Some(true), StartupTaskState::Disabled) => task.RequestEnableAsync()?.await?,
        (Some(false), StartupTaskState::Enabled) => {
            task.Disable()?;
            task.State()?
        }
        (_, state) => state,
    };
    match state {
        StartupTaskState::Enabled => Ok(AutostartState::Enabled),
        StartupTaskState::Disabled => Ok(AutostartState::Disabled),
        StartupTaskState::DisabledByUser => Ok(AutostartState::DisabledByUser),
        StartupTaskState::DisabledByPolicy => Ok(AutostartState::DisabledByPolicy),
        StartupTaskState::EnabledByPolicy => Ok(AutostartState::EnabledByPolicy),
        _ => Err(io::Error::other("Unknown startup task state")),
    }
}

fn registry_autostart(
    root: &RegKey,
    path: &str,
    exe: &Path,
    request: Option<bool>,
) -> io::Result<AutostartState> {
    let command = format!("\"{}\"", exe.display());
    let key = if request == Some(true) {
        if command.encode_utf16().count() > 260 {
            return Err(io::Error::other("Startup command exceeds 260 characters"));
        }
        let (key, _) = root.create_subkey_with_flags(path, KEY_QUERY_VALUE | KEY_SET_VALUE)?;
        key.set_value(VALUE_NAME, &command)?;
        key
    } else {
        let access = if request.is_some() {
            KEY_QUERY_VALUE | KEY_SET_VALUE
        } else {
            KEY_QUERY_VALUE
        };
        match root.open_subkey_with_flags(path, access) {
            Ok(key) => key,
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(AutostartState::Disabled),
            Err(e) => return Err(e),
        }
    };
    match key.get_value::<String, _>(VALUE_NAME) {
        Ok(value) if value == command => {
            if request == Some(false) {
                key.delete_value(VALUE_NAME)?;
                Ok(AutostartState::Disabled)
            } else {
                Ok(AutostartState::Enabled)
            }
        }
        Ok(_) => Ok(AutostartState::Disabled),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(AutostartState::Disabled),
        Err(e) => Err(e),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn toggles_only_this_executable_in_an_isolated_key() {
        let root = RegKey::predef(HKEY_CURRENT_USER);
        let path = format!(r"Software\YutorhythmTest-{}", std::process::id());
        let exe = Path::new(r"C:\My Apps\ゆとリズム\workloggerapp.exe");
        let toggle = |request| registry_autostart(&root, &path, exe, request).unwrap();
        assert_eq!(toggle(None), AutostartState::Disabled);
        assert!(root.open_subkey(&path).is_err());
        assert_eq!(toggle(Some(true)), AutostartState::Enabled);
        let key = root.open_subkey(&path).unwrap();
        let value: String = key.get_value(VALUE_NAME).unwrap();
        assert_eq!(value, r#""C:\My Apps\ゆとリズム\workloggerapp.exe""#);
        let other = Path::new(r"C:\other\workloggerapp.exe");
        registry_autostart(&root, &path, other, Some(false)).unwrap();
        assert_eq!(toggle(None), AutostartState::Enabled);
        assert_eq!(toggle(Some(false)), AutostartState::Disabled);
        assert_eq!(toggle(None), AutostartState::Disabled);
        assert_eq!(toggle(Some(false)), AutostartState::Disabled);
        root.delete_subkey(&path).unwrap();
    }
}
