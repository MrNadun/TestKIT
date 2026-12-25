/**
 * TestKIT මාධ්‍ය අවසර දෝෂ පැහැදිලි කිරීම
 * කැමරා සහ මයික්‍රෆෝන ඉල්ලීම් වලදී ඇතිවන දෝෂ පරිශීලකයාට පැහැදිලිව දන්වයි
 */

/**
 * getUserMedia දෝෂයක් සඳහා පණිවිඩයක් ලබාගැනීම
 * @param {unknown} error
 * @param {'camera'|'microphone'} kind
 * @returns {{ title: string, message: string, permission: string }}
 */
export function describeMediaError(error, kind = 'camera') {
  const label = kind === 'microphone' ? 'Microphone' : 'Camera';
  const name = error && error.name ? error.name : '';

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return {
      title: 'Permission denied',
      permission: 'Denied',
      message: `${label} permission was denied. Allow ${kind} access in your browser site settings, then try again.`
    };
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return {
      title: 'No device found',
      permission: 'Not needed',
      message: `No ${kind} was detected. Connect a ${kind} and try again.`
    };
  }

  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      title: 'Device busy',
      permission: 'Granted',
      message: `Your ${kind} is already in use by another app or tab. Close the other app and try again.`
    };
  }

  if (name === 'AbortError') {
    return {
      title: 'Could not start',
      permission: 'Unknown',
      message: `${label} hardware failed to start. Reconnect the device and try again.`
    };
  }

  return {
    title: 'Could not start',
    permission: 'Error',
    message: `Could not start the ${kind}. Check device availability and browser permissions, then try again.`
  };
}

/**
 * ආරක්ෂිත සන්දර්භය (HTTPS / localhost) පරීක්ෂා කිරීම
 * @returns {boolean}
 */
export function isSecureContextAvailable() {
  return typeof window.isSecureContext === 'undefined' || window.isSecureContext === true;
}
