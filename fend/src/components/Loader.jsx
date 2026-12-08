export default function Loader({ label = "Уншиж байна..." }) {
  return <div className="loader-wrap"><span className="spinner"/><span>{label}</span></div>;
}