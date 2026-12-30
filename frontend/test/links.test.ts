import { expect, test } from 'vitest';
import { emailLink, instagramLink } from '../src/links';

test('links go nowhere until we have somewhere to send people', () => {
  expect([instagramLink(''), emailLink('')]).toEqual([undefined, undefined]);
  expect(instagramLink('cubby')).toBe('https://www.instagram.com/cubby/');
  expect(emailLink('hi@cubby.example')).toBe('mailto:hi@cubby.example');
});
