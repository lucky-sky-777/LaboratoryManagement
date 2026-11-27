export function Divider({ className = "" }: { className?: string }) {
  return (
    <hr
      className={`border-0 border-t border-border w-full my-2 ${className}`}
    />
  );
}
