import { useState } from 'react';
import documentRing from '../../assets/employer/student-document-ring.svg';

type EmployerProfileImageProps = {
  src: string | null;
  className?: string;
  hasTemporaryBadge?: boolean;
};

function EmployerProfileImage({
  src,
  className = 'size-12 rounded-full bg-[#e1e2e4]',
  hasTemporaryBadge = false,
}: EmployerProfileImageProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const imageClassName = hasTemporaryBadge
    ? 'size-full rounded-full bg-[#e1e2e4]'
    : className;
  const image =
    src && failedImage !== src ? (
      <img
        src={src}
        alt=""
        className={`${imageClassName} object-cover`}
        onError={() => setFailedImage(src)}
      />
    ) : (
      <div aria-hidden="true" className={imageClassName} />
    );

  return hasTemporaryBadge ? (
    <div
      className={`${className} relative bg-cover bg-center`}
      style={{ backgroundImage: `url(${documentRing})` }}
    >
      {/* Figma's profile fills 87.5% of the outer circle's diameter. */}
      <div className="absolute inset-[6.25%]">{image}</div>
    </div>
  ) : (
    image
  );
}

export default EmployerProfileImage;
