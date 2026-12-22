import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      offset={{ top: "calc(env(safe-area-inset-top) + 12px)" }}
      mobileOffset={{ top: "calc(env(safe-area-inset-top) + 12px)", left: "12px", right: "12px" }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-2xl group-[.toaster]:border-border group-[.toaster]:bg-card group-[.toaster]:text-foreground group-[.toaster]:shadow-float group-[.toaster]:text-[0.95rem] group-[.toaster]:font-semibold",
          description: "group-[.toast]:text-muted-foreground group-[.toast]:font-normal",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          success: "[&_[data-icon]]:text-hadir",
          error: "[&_[data-icon]]:text-destructive",
          warning: "[&_[data-icon]]:text-terlambat",
          info: "[&_[data-icon]]:text-izin",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
