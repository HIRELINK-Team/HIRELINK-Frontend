import cornersIcon from '../../../assets/icons/student/documents/topik/camera-corners.svg';
import fileIcon from '../../../assets/icons/student/documents/topik/camera-file.svg';
import scanIcon from '../../../assets/icons/student/documents/topik/camera-scan.svg';
import { DocumentCapturePage } from './DocumentCapturePage';

type TopikCameraProps = {
  onBack: () => void;
  onCapture: () => void;
  onFileUpload?: (file: File) => void;
  isUploading?: boolean;
  errorMessage?: string | null;
};

export function TopikCamera(props: TopikCameraProps) {
  return (
    <DocumentCapturePage
      documentKind="topik"
      captureFile={Boolean(props.onFileUpload)}
      cornersIcon={cornersIcon}
      fileIcon={fileIcon}
      scanIcon={scanIcon}
      {...props}
    />
  );
}
