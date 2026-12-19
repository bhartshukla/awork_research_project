import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEV_USER_KEY,
  GUEST_USER_KEY,
  createGuestProfile,
  getActiveScope,
  getOrCreateGuestProfile,
  getStoredDevProfile,
  isGuestProfile,
  persistPreferences,
  persistProfile,
  setActiveScope,
  withStoredPreferences,
} from '../services/guestIdentity';
import { getStoredDevToken } from '../services/api';

describe('guest identity scoping helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a guest profile with a guest uid and updates the active workspace scope', () => {
    const profile = createGuestProfile();
    expect(profile.uid.startsWith('guest-')).toBe(true);
    expect(isGuestProfile(profile)).toBe(true);
    expect(localStorage.getItem(GUEST_USER_KEY)).toContain(profile.uid);
    expect(getActiveScope()).toBe(profile.uid);
    expect(localStorage.getItem(DEV_USER_KEY)).toBeNull();
  });

  it('keeps guest preferences on the guest profile and not the dev profile key', () => {
    const guest = getOrCreateGuestProfile();
    persistPreferences(guest.uid, {
      researchInterests: ['NLP'],
      preferredDomains: ['AI'],
    });
    const refreshed = withStoredPreferences({ ...guest, researchInterests: [], preferredDomains: [] });
    expect(refreshed.researchInterests).toEqual(['NLP']);
    expect(refreshed.preferredDomains).toEqual(['AI']);
    expect(localStorage.getItem(`${'awork_profile_prefs'}_${guest.uid}`)).toContain('NLP');

    persistProfile('guest', { ...refreshed, isDevUser: true });
    expect(localStorage.getItem(DEV_USER_KEY)).toBeNull();
    expect(isGuestProfile(getOrCreateGuestProfile())).toBe(true);
  });

  it('resolves the active scope explicitly without mixing identities', () => {
    const guest = createGuestProfile();
    const devProfile = {
      ...guest,
      uid: 'dev-researcher-001',
      displayName: 'Dev Researcher',
      isDevUser: true,
    };
    persistProfile('dev', devProfile);
    setActiveScope(devProfile.uid);

    expect(getActiveScope()).toBe(devProfile.uid);
    expect(getStoredDevProfile()?.uid).toBe(devProfile.uid);
    expect(isGuestProfile(devProfile)).toBe(false);

    setActiveScope(guest.uid);
    expect(getActiveScope()).toBe(guest.uid);
    // The active workspace scope drives API auth even while a dev profile key exists.
    expect(getStoredDevToken()).toContain(`dev-local:${guest.uid}:`);
  });
});
