/**
 * Where players can find us. We have neither yet. While one is empty its link goes nowhere, so
 * nobody ends up at a stranger's.
 */
export const INSTAGRAM: string = ''; // Without the @
export const EMAIL: string = '';

export const instagramLink = (name: string) =>
  name ? `https://www.instagram.com/${name}/` : undefined;
export const emailLink = (address: string) => (address ? `mailto:${address}` : undefined);
