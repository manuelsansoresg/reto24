import Image from "next/image";
import Link from "next/link";
export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="RETO24, inicio">
      <Image
        priority
        src="/reto24.webp"
        width={138}
        height={92}
        alt="RETO24.com"
      />
    </Link>
  );
}
