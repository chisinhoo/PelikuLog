import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./components/MainLayout";

function NotFound() {
  return (
    <div className="page">
      <h1 className="heading">Page not found</h1>
      <p className="mt-2 text-muted">This page does not exist yet.</p>
    </div>
  );
}

export default function App() {
  return (
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<p className="page text-muted">PelikuLog is running. The home page comes in Part 5.</p>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
  );
}
