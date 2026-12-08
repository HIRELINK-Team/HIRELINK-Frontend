import { useState } from 'react';
import './EmployerProfileImage.css';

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
    ? 'block size-full rounded-full bg-[#e1e2e4] object-center'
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
      className={`${className} employer-badged-profile grid shrink-0 place-items-center bg-[#00e7ba]! shadow-[0_0_12px_rgba(0,231,186,0.24)]`}
    >
      {/* Inset the photo a little further to make the existing badge ring clearer. */}
      <div className="size-5/6 overflow-hidden rounded-full">{image}</div>
    </div>
  ) : (
    image
  );
}

export default EmployerProfileImage;
