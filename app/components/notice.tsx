export function Notice({
  kind,
  children,
}: {
  kind: "error" | "success";
  children: React.ReactNode;
}) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-lg border bg-panel px-4 py-3 font-medium ${
        kind === "error" ? "border-danger text-danger" : "border-water text-water-dark"
      }`}
    >
      {children}
    </p>
  );
}
