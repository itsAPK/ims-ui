import Spinner from "@/components/ui/Spinner";

export default function FullPageLoading() {
  return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <Spinner className="h-10 w-10 border-[3px]" />
    </div>
  );
}
