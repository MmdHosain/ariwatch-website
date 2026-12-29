import { localMediaUrl } from '../../../services/media';
import { Watch } from "../../../types";
export function ProductGallery({ watch, isFa }: { watch: Watch; isFa: boolean }) {
  return <div className="w-full lg:w-[55%]">
    <div className="w-full aspect-square md:aspect-[4/5] bg-white border border-gray-100 p-6 md:p-10 flex items-center justify-center overflow-hidden">
      <img src={localMediaUrl(watch.imageUrl)} alt={watch.name} className="w-full h-full object-contain" />
    </div>
  </div>;
}
