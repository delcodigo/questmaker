import { useUi } from "../store/ui";

export function Notice() {
  const notice = useUi((s) => s.notice);
  const setNotice = useUi((s) => s.setNotice);
  if (!notice) return null;
  return (
    <div className="notice" role="alert">
      <p>{notice}</p>
      <button onClick={() => setNotice(undefined)}>Dismiss</button>
    </div>
  );
}
