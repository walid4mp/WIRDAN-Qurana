jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'ar' }], getCalendars: () => [{ uses24hourClock: true, timeZone: 'Africa/Algiers' }] }));
