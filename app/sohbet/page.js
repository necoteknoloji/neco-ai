'use client';
import { useState } from 'react';
import Sidebar from '../Sidebar';
import AuthModal from '../AuthModal';
import ChatArea from '../ChatArea';
import LiveChatModal from '../LiveChatModal';
import { supabase, useChatLogic } from '../useChatLogic';

export default function SohbetPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLiveChat, setShowLiveChat] = useState(false);
  const logic = useChatLogic();

  return (
    <div style={{ display: 'flex', height: '100dvh', width: '100vw', backgroundColor: logic.theme === 'light' ? '#f8fafc' : '#030712', color: logic.theme === 'light' ? '#0f172a' : '#fff', overflow: 'hidden' }}>
      <Sidebar
        theme={logic.theme} toggleTheme={logic.toggleTheme}
        sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}
        mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}
        activeView={logic.activeView} setActiveView={logic.setActiveView}
        chats={logic.chats} currentChatId={logic.currentChatId} setCurrentChatId={logic.setCurrentChatId}
        handleNewChat={logic.handleNewChat} handleTogglePin={logic.handleTogglePin}
        handleDeleteChat={logic.handleDeleteChat} handleRenameChat={logic.handleRenameChat}
        sessionUser={logic.sessionUser} displayName={logic.displayName} onOpenAuth={() => setShowAuthModal(true)}
      />
      <ChatArea
        theme={logic.theme} setMobileOpen={setMobileOpen} activeView={logic.activeView}
        chats={logic.chats} currentChat={logic.currentChat} allLibraryImages={logic.allLibraryImages}
        displayName={logic.displayName} loading={logic.loading} loadingText={logic.loadingText}
        imageMode={logic.imageMode} input={logic.input} setInput={logic.setInput}
        attachment={logic.attachment} setAttachment={logic.setAttachment}
        handleFileChange={logic.handleFileChange} handleSend={logic.handleSend}
        handleRegenerate={logic.handleRegenerate} handleExportChat={logic.handleExportChat}
        setImageMode={logic.setImageMode} onOpenLive={() => setShowLiveChat(true)}
      />
      {showAuthModal && (
        <AuthModal
          supabase={supabase} sessionUser={logic.sessionUser} displayName={logic.displayName}
          aiStyle={logic.aiStyle} setAiStyle={logic.changeAiStyle}
          aiMode={logic.aiMode} setAiMode={logic.changeAiMode}
          userMemory={logic.userMemory} setUserMemory={logic.changeUserMemory}
          onClearChats={logic.handleClearChats} onClose={() => setShowAuthModal(false)}
        />
      )}
      {showLiveChat && (
        <LiveChatModal
          userName={logic.displayName} aiStyle={logic.aiStyle} aiMode={logic.aiMode}
          onClose={() => setShowLiveChat(false)}
        />
      )}
    </div>
  );
}
