import { useState } from 'react';

type EmployerProfileImageProps = {
  src: string | null;
  className?: string;
};

function EmployerProfileImage({
  src,
  className = 'size-12 rounded-full bg-[#e1e2e4]',
}: EmployerProfileImageProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  return src && failedImage !== src ? (
    <img
      src={src}
      alt=""
      className={`${className} object-cover`}
      onError={() => setFailedImage(src)}
    />
  ) : (
    <div aria-hidden="true" className={className} />
  );
}

export default EmployerProfileImage;
