import { Image } from 'react-native';
import {
  FREE_EXERCISE_DB_BASE_URL,
  getExerciseImageUrls,
  getExerciseThumbnailUrl,
} from '@/features/exercises/exercise-images-data';

describe('exercise-images-data', () => {
  it('returns valid dual photo URLs for core compound lifts with or without accents', () => {
    const benchWithAccents = getExerciseImageUrls('Press de banca');
    expect(benchWithAccents).not.toBeNull();
    expect(benchWithAccents?.dbId).toBe('Barbell_Bench_Press_-_Medium_Grip');
    expect(benchWithAccents?.start).toBe(
      `${FREE_EXERCISE_DB_BASE_URL}/Barbell_Bench_Press_-_Medium_Grip/0.jpg`,
    );
    expect(benchWithAccents?.end).toBe(
      `${FREE_EXERCISE_DB_BASE_URL}/Barbell_Bench_Press_-_Medium_Grip/1.jpg`,
    );

    const squat = getExerciseImageUrls('Sentadilla trasera');
    expect(squat).not.toBeNull();
    expect(squat?.dbId).toBe('Barbell_Full_Squat');

    const deadlift = getExerciseImageUrls('Peso muerto convencional');
    expect(deadlift).not.toBeNull();
    expect(deadlift?.dbId).toBe('Barbell_Deadlift');

    const pullups = getExerciseImageUrls('Dominadas');
    expect(pullups).not.toBeNull();
    expect(pullups?.dbId).toBe('Pullups');
  });

  it('provides single thumbnail URL for picker avatars', () => {
    const thumb = getExerciseThumbnailUrl('Press banca');
    expect(thumb).toBe(`${FREE_EXERCISE_DB_BASE_URL}/Barbell_Bench_Press_-_Medium_Grip/0.jpg`);
  });

  it('returns null for unknown or custom exercises gracefully', () => {
    expect(getExerciseImageUrls('Press vikingo inventado')).toBeNull();
    expect(getExerciseThumbnailUrl('Press vikingo inventado')).toBeNull();
  });

  it('prefers the bundled offline asset when asset resolution succeeds', () => {
    const spy = jest
      .spyOn(Image, 'resolveAssetSource')
      .mockReturnValue({ uri: 'file:///bundled.jpg', width: 10, height: 10, scale: 1 });
    const urls = getExerciseImageUrls('Press de banca');
    expect(urls?.start).toBe('file:///bundled.jpg');
    expect(urls?.end).toBe('file:///bundled.jpg');
    expect(urls?.dbId).toBe('Barbell_Bench_Press_-_Medium_Grip');
    spy.mockRestore();
  });

  it('falls back to the remote URL when asset resolution fails or yields no uri', () => {
    // In jest the bundled asset cannot be resolved, which is exactly the
    // fallback path a missing local asset takes in production.
    const spy = jest.spyOn(Image, 'resolveAssetSource').mockReturnValue(undefined);
    const urls = getExerciseImageUrls('Press de banca');
    expect(urls?.start).toBe(
      `${FREE_EXERCISE_DB_BASE_URL}/Barbell_Bench_Press_-_Medium_Grip/0.jpg`,
    );
    expect(urls?.end).toBe(`${FREE_EXERCISE_DB_BASE_URL}/Barbell_Bench_Press_-_Medium_Grip/1.jpg`);
    spy.mockRestore();
  });
});
