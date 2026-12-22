import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeaderHalaman({ judul }: { judul: string }) {
  return (
    <header className="page-header border-b bg-card/90 pt-safe backdrop-blur-xl">
      <div className="mx-auto grid max-w-3xl grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-4 sm:px-6">
        <Button asChild variant="outline" size="icon" aria-label="Kembali ke beranda">
          <Link to="/beranda"><ArrowLeft /></Link>
        </Button>
        <h1 className="min-w-0 break-words text-xl font-extrabold sm:text-2xl">{judul}</h1>
      </div>
    </header>
  );
}
