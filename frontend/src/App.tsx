import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Header } from './components/navigation/Header';
import { Footer } from './components/navigation/Footer';
import { AskTornRingDrawer } from './components/ai/AskTornRingDrawer';
import { AuthProvider } from './context/AuthContext';
import { SidebarProvider, useSidebar } from './context/SidebarContext';
import { ProtectedRoute } from './components/navigation/ProtectedRoute';
import HomePage from './pages/HomePage';
import GamingPage from './pages/GamingPage';
import CategoryFeedPage from './pages/CategoryFeedPage';
import GamesDirectoryPage from './pages/GamesDirectoryPage';
import MoviesPage from './pages/MoviesPage';
import AnimePage from './pages/AnimePage';
import ComicsPage from './pages/ComicsPage';
import EsportsPage from './pages/EsportsPage';
import SportsPage from './pages/SportsPage';
import ReviewsPage from './pages/ReviewsPage';
import GuidesPage from './pages/GuidesPage';
import TechPage from './pages/TechPage';
import PersonDetailPage from './pages/PersonDetailPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import VideosPage from './pages/VideosPage';
import NotFoundPage from './pages/NotFoundPage';
import ArticlePage from './pages/ArticlePage';
import CategoryPage from './pages/CategoryPage';
import SearchPage from './pages/SearchPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminContentPage from './pages/AdminContentPage';
import DiscoverPage from './pages/DiscoverPage';
import MediaDetailPage from './pages/MediaDetailPage';

function AppContent() {
  const { sidebarOpen, toggleSidebar } = useSidebar();

  return (
    <div className="app">
      <Header sidebarOpen={sidebarOpen} onToggle={toggleSidebar} />
      <Routes>
        <Route path="/" element={<HomePage sidebarOpen={sidebarOpen} onToggle={toggleSidebar} />} />
            <Route path="/gaming" element={<GamingPage />} />
            <Route path="/anime" element={<AnimePage />} />
            <Route path="/esports" element={<EsportsPage />} />
            <Route path="/tech" element={<TechPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/guides" element={<GuidesPage />} />
            <Route path="/tv" element={<MoviesPage />} />
            <Route path="/movies" element={<MoviesPage />} />
            <Route path="/comics" element={<ComicsPage />} />
            <Route path="/news" element={<CategoryFeedPage />} />
            <Route path="/business" element={<CategoryFeedPage />} />
            <Route path="/science" element={<CategoryFeedPage />} />
            <Route path="/sports" element={<SportsPage />} />
            <Route path="/lifestyle" element={<CategoryFeedPage />} />
            <Route path="/community" element={<CategoryFeedPage />} />
            <Route path="/discover" element={<DiscoverPage />} />
                        <Route path="/anime/:slug" element={<MediaDetailPage />} />
                        <Route path="/movies/:slug" element={<MediaDetailPage />} />
            <Route path="/person/:id" element={<PersonDetailPage />} />
                        <Route path="/tv/:slug" element={<MediaDetailPage />} />
                        <Route path="/esports/:slug" element={<MediaDetailPage />} />
                        <Route path="/games" element={<GamesDirectoryPage />} />
                        <Route path="/games/:slug" element={<MediaDetailPage />} />
            <Route path="/articles/:slug" element={<ArticleDetailPage />} />
            <Route path="/reviews/:slug" element={<ArticleDetailPage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/videos/:videoId" element={<VideosPage />} />
            <Route path="/article/:slug" element={<ArticlePage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/content"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminContentPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
      <Footer />
      <AskTornRingDrawer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SidebarProvider>
          <AppContent />
        </SidebarProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
