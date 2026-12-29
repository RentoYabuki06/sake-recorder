export function PhotoButton({ label, capture, main, onPick }: {
  label: string;
  capture?: boolean;
  main?: boolean;
  onPick: (file: File) => void;
}) {
  return (
    <label className={`btn min-h-13 cursor-pointer text-base has-focus-visible:outline-2 ${main ? "btn-main" : ""}`}>
      {label}
      <input
        type="file"
        accept="image/*"
        capture={capture ? "environment" : undefined}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
    </label>
  );
}
