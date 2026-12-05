import womanCap from '../assets/images/student/profile/01_woman_cap.png';
import manCap from '../assets/images/student/profile/02_man_cap.png';
import cat from '../assets/images/student/profile/03_cat.png';
import dog from '../assets/images/student/profile/04_dog.png';
import rabbit from '../assets/images/student/profile/05_rabbit.png';
import womanGlasses from '../assets/images/student/profile/06_woman_glasses.png';
import manGlasses from '../assets/images/student/profile/07_man_glasses.png';
import bear from '../assets/images/student/profile/08_bear.png';
import penguin from '../assets/images/student/profile/09_penguin.png';
import fox from '../assets/images/student/profile/10_fox.png';
import manMintShirt from '../assets/images/student/profile/11_man_mint_shirt.png';
import womanBob from '../assets/images/student/profile/12_woman_bob.png';
import sheep from '../assets/images/student/profile/13_sheep.png';
import frog from '../assets/images/student/profile/14_frog.png';
import otter from '../assets/images/student/profile/15_otter.png';
import womanBeret from '../assets/images/student/profile/16_woman_beret.png';
import manBeanie from '../assets/images/student/profile/17_man_beanie.png';
import panda from '../assets/images/student/profile/18_panda.png';
import chick from '../assets/images/student/profile/19_chick.png';
import deer from '../assets/images/student/profile/20_deer.png';

const STUDENT_PROFILE_IMAGES: Readonly<Record<number, string>> = {
  1: womanCap,
  2: manCap,
  3: cat,
  4: dog,
  5: rabbit,
  6: womanGlasses,
  7: manGlasses,
  8: bear,
  9: penguin,
  10: fox,
  11: manMintShirt,
  12: womanBob,
  13: sheep,
  14: frog,
  15: otter,
  16: womanBeret,
  17: manBeanie,
  18: panda,
  19: chick,
  20: deer,
};

export function getStudentProfileImage(
  profileImageNumber: number | null,
): string | null {
  if (
    typeof profileImageNumber !== 'number' ||
    !Number.isInteger(profileImageNumber) ||
    profileImageNumber < 1 ||
    profileImageNumber > 20
  ) {
    return null;
  }

  return STUDENT_PROFILE_IMAGES[profileImageNumber] ?? null;
}

export function getWorkplaceProfileImage(
  workplaceId: number | null | undefined,
): string | null {
  if (
    typeof workplaceId !== 'number' ||
    !Number.isSafeInteger(workplaceId) ||
    workplaceId <= 0
  ) {
    return null;
  }

  return getStudentProfileImage(((workplaceId - 1) % 20) + 1);
}
