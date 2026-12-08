import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserRound, Mail, Lock, ArrowRight } from "lucide-react";
import { AuthLayout } from "./Login";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { getError } from "../api";

export default function Register() {
  const {register}=useAuth(),navigate=useNavigate();
  const {notify}=useToast();
  const [name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false);
  const submit=async e=>{e.preventDefault();setBusy(true);try{await register({name,email,password});notify.success("Бүртгэл амжилттай үүслээ. Тавтай морил!");navigate("/");}catch(err){notify.error(getError(err));}finally{setBusy(false);}};
  const googleSuccess=account=>{notify.success(`Google бүртгэлээр амжилттай нэвтэрлээ. Тавтай морил${account?.name ? ", " + account.name : ""}!`);navigate("/");};
  return <AuthLayout title="Бүртгэл үүсгэх" subtitle="Өөрийн номын ертөнцийг өнөөдрөөс эхлүүлээрэй."><form className="auth-form" onSubmit={submit}><label className="field-label">Нэр<div className="input-wrap"><UserRound/><input required value={name} onChange={e=>setName(e.target.value)} placeholder="Таны нэр"/></div></label><label className="field-label">И-мэйл хаяг<div className="input-wrap"><Mail/><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></div></label><label className="field-label">Нууц үг<div className="input-wrap"><Lock/><input type="password" minLength="6" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Хамгийн багадаа 6 тэмдэгт"/></div></label><button className="button button-dark full-button" disabled={busy}>{busy?"Бүртгэж байна...":"Бүртгүүлэх"} <ArrowRight size={17}/></button></form><GoogleAuthButton onSuccess={googleSuccess}/><div className="auth-switch">Бүртгэлтэй юу? <Link to="/login">Нэвтрэх</Link></div></AuthLayout>;
}