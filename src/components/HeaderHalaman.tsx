import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeaderHalaman({ judul }: { judul: string }) {
  return (
    <header className="page-header bar-atas border-b bg-card/90 backdrop-blur-xl">
      <div className="mx-auto grid max-w-3xl grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 sm:px-6">
        <Button asChild variant="outline" size="icon" className="size-11" aria-label="Kembali ke beranda">
          <Link to="/beranda"><ArrowLeft /></Link>
        </Button>
        <h1 className="min-w-0 break-words text-2xl font-extrabold">{judul}</h1>
      </div>
    </header>
  );
}
