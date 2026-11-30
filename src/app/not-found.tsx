import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";

export default function NotFound() {
  return (
    <div className="py-24 px-4 sm:px-8 max-w-2xl mx-auto text-center flex flex-col items-center">
      <div className="p-6 bg-[#42050A] mb-6">
        <Image
          src="/brand/logo-kezeiah-gold.png"
          alt="Nohara by Kezeiah"
          width={180}
          height={123}
          className="h-24 w-auto object-contain"
        />
      </div>

      <span className="caption-4 tracking-[0.2em] uppercase text-[#42050A]">
        PAGE 404
      </span>
      <h1 className="font-editorial heading-2 text-[#141211] mt-2">
        This page could not be found
      </h1>
      <p className="body-3 text-[#5C554F] mt-3 max-w-[460px]">
        The kurti or link you followed may have moved. Head back to browse the full Nohara collection.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="btn-main button-md">
          <ArrowLeft size={16} weight="regular" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <Link href="/collection" className="btn-secondary button-md">
          Browse collection
        </Link>
      </div>
    </div>
  );
}
