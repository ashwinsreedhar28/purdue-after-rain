export const crouchFlag=1;
export const punchFlag=2;
export const waveFlag=4;
export const emoteFlags=[0,crouchFlag,punchFlag,crouchFlag|punchFlag,waveFlag,crouchFlag|waveFlag];
export const emoteDuration=action=>action===punchFlag?.46:1.18;
