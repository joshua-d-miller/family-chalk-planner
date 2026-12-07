/*
===============================================================================
 Family Chalk Planner | Demo | passkeys.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     @simplewebauthn/server for the demo: passkeys need the board's own
     address (and ~70 KB the demo's first visit is better without), so
     adding one or signing in with one is "Not in the demo" (the console
     says so beside them).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

const no = async (): Promise<never> => {
  throw new Error('Not in the demo: passkeys work on your own board');
};
export type AuthenticatorTransport = string;
export const generateRegistrationOptions = no;
export const verifyRegistrationResponse = no;
export const generateAuthenticationOptions = no;
export const verifyAuthenticationResponse = no;
