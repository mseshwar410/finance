import { BrowserRouter, Routes } from "react-router-dom";
import { AuthProvider } from "./authentication/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { appRoutes } from "./routers/AppRoutes";
import "./App.css";


export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>{appRoutes}</Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}