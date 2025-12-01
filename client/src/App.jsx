import { BrowserRouter, Routes } from "react-router-dom";
import { AuthProvider } from "./authentication/AuthContext";
import { appRoutes } from "./routers/AppRoutes";
import "./App.css";


export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>{appRoutes}</Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}