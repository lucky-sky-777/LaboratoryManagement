export function Divider({ className = "" }: { className?: string }) {
  return (
    <hr
      className={`border-0 border-t border-[#c1c9be]/40 w-full my-2 ${className}`}
    />
  );
}
