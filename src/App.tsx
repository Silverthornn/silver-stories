import { useState, useEffect } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { StoryPage } from './pages/StoryPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditorPage } from './pages/EditorPage';

type Page = 'home' | 'story' | 'login' | 'dashboard' | 'editor';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [storyId, setStoryId] = useState<string | undefined>();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const story = params.get('story');
    const editor = params.get('editor');
    const page = params.get('page');

    if (story) {
      setCurrentPage('story');
      setStoryId(story);
    } else if (editor) {
      setCurrentPage('editor');
      setStoryId(editor);
    } else if (page) {
      setCurrentPage(page as Page);
    }
  }, []);

  const navigate = (page: Page, id?: string) => {
    setCurrentPage(page);
    setStoryId(id);

    if (page === 'story' && id) {
      window.history.pushState({}, '', `?story=${id}`);
    } else if (page === 'editor' && id) {
      window.history.pushState({}, '', `?editor=${id}`);
    } else if (page === 'editor' && !id) {
      window.history.pushState({}, '', `?page=editor`);
    } else if (page === 'dashboard') {
      window.history.pushState({}, '', `?page=dashboard`);
    } else if (page === 'login') {
      window.history.pushState({}, '', `?page=login`);
    } else {
      window.history.pushState({}, '', '/');
    }
  };

  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
          <Header onNavigate={navigate} currentPage={currentPage} />

          {currentPage === 'home' && <HomePage onNavigate={navigate} />}
          {currentPage === 'story' && storyId && (
            <StoryPage storyId={storyId} onNavigate={navigate} />
          )}
          {currentPage === 'login' && <LoginPage onNavigate={navigate} />}
          {currentPage === 'dashboard' && <DashboardPage onNavigate={navigate} />}
          {currentPage === 'editor' && (
            <EditorPage storyId={storyId} onNavigate={navigate} />
          )}
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
