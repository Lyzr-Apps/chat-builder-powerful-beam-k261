'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { IoSend, IoChatbubbles, IoSearch, IoAdd, IoPeople, IoClose, IoSparkles, IoCheckmark, IoChevronBack, IoPersonAdd, IoExitOutline, IoVolumeOff, IoPencil, IoTrash, IoCopy } from 'react-icons/io5'
import { HiSparkles, HiUserGroup } from 'react-icons/hi2'
import { BsCheck2All, BsRobot } from 'react-icons/bs'
import { FiEdit3, FiX } from 'react-icons/fi'
import { RiRobot2Line } from 'react-icons/ri'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

// ─── Constants ───────────────────────────────────────────────────────────────

const CHAT_ASSISTANT_AGENT_ID = '699ef8c564e1fa89bdac0c2b'

// ─── Types ───────────────────────────────────────────────────────────────────

interface Contact {
  id: string
  name: string
  avatar: string
  online: boolean
  lastSeen?: string
}

interface Message {
  id: string
  senderId: string
  text: string
  timestamp: string
  status: 'sent' | 'delivered' | 'read'
  isAISuggestion?: boolean
}

interface Conversation {
  id: string
  type: 'direct' | 'group'
  name: string
  avatar: string
  members: Contact[]
  messages: Message[]
  unreadCount: number
  lastMessage: string
  lastMessageTime: string
  isPinned?: boolean
  isMuted?: boolean
}

interface AgentResponseData {
  response_type?: string
  suggestions?: string[]
  summary?: string
  composed_message?: string
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const CONTACTS: Contact[] = [
  { id: 'c1', name: 'James Worthington', avatar: 'JW', online: true },
  { id: 'c2', name: 'Sophia Laurent', avatar: 'SL', online: true },
  { id: 'c3', name: 'Marcus Chen', avatar: 'MC', online: false, lastSeen: '2h ago' },
  { id: 'c4', name: 'Elena Vasquez', avatar: 'EV', online: true },
  { id: 'c5', name: 'David Kim', avatar: 'DK', online: false, lastSeen: '30m ago' },
  { id: 'c6', name: 'Aria Patel', avatar: 'AP', online: true },
  { id: 'c7', name: 'Oliver Brooks', avatar: 'OB', online: false, lastSeen: '1h ago' },
  { id: 'c8', name: 'Nina Rossi', avatar: 'NR', online: true },
]

function createInitialConversations(): Conversation[] {
  return [
    {
      id: 'conv1',
      type: 'direct',
      name: 'James Worthington',
      avatar: 'JW',
      members: [CONTACTS[0]],
      messages: [
        { id: 'm1', senderId: 'c1', text: 'Have you reviewed the quarterly projections yet?', timestamp: '10:15 AM', status: 'read' },
        { id: 'm2', senderId: 'me', text: 'Yes, the numbers look promising. Revenue is up 18% from last quarter.', timestamp: '10:18 AM', status: 'read' },
        { id: 'm3', senderId: 'c1', text: 'Excellent. The board will be pleased. Can we schedule a call to discuss the presentation strategy?', timestamp: '10:22 AM', status: 'read' },
        { id: 'm4', senderId: 'me', text: 'Absolutely. How does Thursday at 2 PM work for you?', timestamp: '10:25 AM', status: 'read' },
        { id: 'm5', senderId: 'c1', text: 'Thursday works perfectly. I will send a calendar invite shortly. Also, could you prepare a brief summary of the key highlights?', timestamp: '10:30 AM', status: 'read' },
      ],
      unreadCount: 0,
      lastMessage: 'Thursday works perfectly. I will send a calendar invite shortly.',
      lastMessageTime: '10:30 AM',
      isPinned: true,
    },
    {
      id: 'conv2',
      type: 'group',
      name: 'Design Team',
      avatar: 'DT',
      members: [CONTACTS[1], CONTACTS[3], CONTACTS[5]],
      messages: [
        { id: 'm6', senderId: 'c2', text: 'The new brand guidelines are ready for review.', timestamp: '9:45 AM', status: 'read' },
        { id: 'm7', senderId: 'c4', text: 'I have some thoughts on the typography choices. Can we discuss?', timestamp: '9:50 AM', status: 'read' },
        { id: 'm8', senderId: 'me', text: 'Let us set up a design critique session this afternoon.', timestamp: '9:55 AM', status: 'read' },
        { id: 'm9', senderId: 'c6', text: 'I can present the motion design concepts during that session as well.', timestamp: '10:02 AM', status: 'read' },
        { id: 'm10', senderId: 'c2', text: 'Perfect. 3 PM in the main conference room?', timestamp: '10:05 AM', status: 'delivered' },
      ],
      unreadCount: 2,
      lastMessage: 'Perfect. 3 PM in the main conference room?',
      lastMessageTime: '10:05 AM',
      isPinned: true,
    },
    {
      id: 'conv3',
      type: 'direct',
      name: 'Sophia Laurent',
      avatar: 'SL',
      members: [CONTACTS[1]],
      messages: [
        { id: 'm11', senderId: 'c2', text: 'The Paris exhibition opening is confirmed for March 15th.', timestamp: 'Yesterday', status: 'read' },
        { id: 'm12', senderId: 'me', text: 'Wonderful news. Have the invitations been finalized?', timestamp: 'Yesterday', status: 'read' },
        { id: 'm13', senderId: 'c2', text: 'Almost. We need your approval on the guest list. I will send it over today.', timestamp: 'Yesterday', status: 'read' },
      ],
      unreadCount: 0,
      lastMessage: 'Almost. We need your approval on the guest list.',
      lastMessageTime: 'Yesterday',
    },
    {
      id: 'conv4',
      type: 'direct',
      name: 'Marcus Chen',
      avatar: 'MC',
      members: [CONTACTS[2]],
      messages: [
        { id: 'm14', senderId: 'me', text: 'How is the API integration coming along?', timestamp: 'Yesterday', status: 'read' },
        { id: 'm15', senderId: 'c3', text: 'Making solid progress. The authentication layer is complete. Working on the data sync module now.', timestamp: 'Yesterday', status: 'read' },
        { id: 'm16', senderId: 'c3', text: 'Should be ready for testing by end of week.', timestamp: 'Yesterday', status: 'read' },
      ],
      unreadCount: 1,
      lastMessage: 'Should be ready for testing by end of week.',
      lastMessageTime: 'Yesterday',
    },
    {
      id: 'conv5',
      type: 'group',
      name: 'Project Alpha',
      avatar: 'PA',
      members: [CONTACTS[0], CONTACTS[2], CONTACTS[4], CONTACTS[6]],
      messages: [
        { id: 'm17', senderId: 'c5', text: 'Sprint planning is tomorrow at 10 AM.', timestamp: 'Mon', status: 'read' },
        { id: 'm18', senderId: 'c3', text: 'I have updated the backlog with new priorities.', timestamp: 'Mon', status: 'read' },
        { id: 'm19', senderId: 'c1', text: 'Good work. Let us make sure we address the performance issues first.', timestamp: 'Mon', status: 'read' },
        { id: 'm20', senderId: 'me', text: 'Agreed. I will prepare the performance audit report.', timestamp: 'Mon', status: 'read' },
      ],
      unreadCount: 0,
      lastMessage: 'Agreed. I will prepare the performance audit report.',
      lastMessageTime: 'Mon',
    },
    {
      id: 'conv6',
      type: 'direct',
      name: 'Elena Vasquez',
      avatar: 'EV',
      members: [CONTACTS[3]],
      messages: [
        { id: 'm21', senderId: 'c4', text: 'The client feedback from the last sprint demo was overwhelmingly positive.', timestamp: 'Sun', status: 'read' },
        { id: 'm22', senderId: 'me', text: 'That is great to hear. Any specific features they highlighted?', timestamp: 'Sun', status: 'read' },
        { id: 'm23', senderId: 'c4', text: 'They loved the dashboard analytics and the real-time notifications. Wanted more customization options though.', timestamp: 'Sun', status: 'read' },
      ],
      unreadCount: 0,
      lastMessage: 'They loved the dashboard analytics and the real-time notifications.',
      lastMessageTime: 'Sun',
    },
    {
      id: 'conv7',
      type: 'direct',
      name: 'Aria Patel',
      avatar: 'AP',
      members: [CONTACTS[5]],
      messages: [
        { id: 'm24', senderId: 'c6', text: 'Can you review the contract draft before Friday?', timestamp: 'Sat', status: 'read' },
        { id: 'm25', senderId: 'me', text: 'I will have it reviewed by Thursday evening.', timestamp: 'Sat', status: 'read' },
      ],
      unreadCount: 0,
      lastMessage: 'I will have it reviewed by Thursday evening.',
      lastMessageTime: 'Sat',
    },
  ]
}

// ─── Sample Data ─────────────────────────────────────────────────────────────

function createSampleSmartReplies(): string[] {
  return [
    'That sounds perfect. I will prepare the highlights document right away.',
    'Great, Thursday at 2 PM is confirmed. Looking forward to it.',
    'Will do. I will have the summary ready by Wednesday.'
  ]
}

function createSampleSummary(): string {
  return 'James and you discussed the quarterly projections which show an 18% revenue increase. A board presentation is being planned, with a strategy call scheduled for Thursday at 2 PM. James will send a calendar invite and you need to prepare a summary of key highlights.'
}

function createSampleCompose(): string {
  return 'Hi James, I have completed the key highlights summary for the board presentation. The document covers our 18% revenue growth, major client acquisitions, and projected targets for next quarter. I will share it with you before our Thursday call. Let me know if you need any specific data points included.'
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getSenderName(senderId: string): string {
  const contact = CONTACTS.find(c => c.id === senderId)
  return contact?.name?.split(' ')[0] ?? 'Unknown'
}

function getAvatarColor(avatar: string): string {
  const colors = [
    'bg-amber-800/60',
    'bg-emerald-800/60',
    'bg-sky-800/60',
    'bg-rose-800/60',
    'bg-violet-800/60',
    'bg-teal-800/60',
    'bg-orange-800/60',
    'bg-indigo-800/60',
  ]
  let hash = 0
  for (let i = 0; i < avatar.length; i++) {
    hash = avatar.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

// ─── ErrorBoundary ───────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Avatar Component ────────────────────────────────────────────────────────

function AvatarCircle({ avatar, online, size = 'md' }: { avatar: string; online?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-14 h-14 text-lg' : 'w-10 h-10 text-sm'
  return (
    <div className="relative flex-shrink-0">
      <div className={`${sizeClasses} ${getAvatarColor(avatar)} flex items-center justify-center font-light tracking-wider text-foreground border border-border`}>
        {avatar}
      </div>
      {online && (
        <div className={`absolute bottom-0 right-0 ${size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} bg-emerald-500 border-2 border-background rounded-full`} />
      )}
    </div>
  )
}

// ─── Context Menu ────────────────────────────────────────────────────────────

function MessageContextMenu({ x, y, onCopy, onDelete, onClose }: { x: number; y: number; onCopy: () => void; onDelete: () => void; onClose: () => void }) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  return (
    <div ref={menuRef} style={{ position: 'fixed', top: y, left: x, zIndex: 100 }} className="bg-popover border border-border shadow-lg py-1 min-w-[140px]">
      <button onClick={onCopy} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-light tracking-wide hover:bg-secondary transition-colors text-foreground">
        <IoCopy className="w-4 h-4 text-muted-foreground" />
        Copy
      </button>
      <button onClick={onDelete} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-light tracking-wide hover:bg-secondary transition-colors text-destructive">
        <IoTrash className="w-4 h-4" />
        Delete
      </button>
    </div>
  )
}

// ─── Conversation List Item ──────────────────────────────────────────────────

function ConversationItem({ conversation, isActive, onClick }: { conversation: Conversation; isActive: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-4 px-5 py-4 transition-all duration-200 text-left border-b border-border/50 relative ${isActive ? 'bg-secondary border-l-2 border-l-primary' : 'hover:bg-secondary/50'}`}>
      <AvatarCircle avatar={conversation.avatar} online={conversation.type === 'direct' ? conversation.members[0]?.online : undefined} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className={`text-sm tracking-wide truncate ${isActive ? 'text-primary font-normal' : 'font-light text-foreground'}`}>
            {conversation.name}
          </span>
          <span className={`text-xs tracking-wide flex-shrink-0 ml-2 ${conversation.unreadCount > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
            {conversation.lastMessageTime}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs font-light text-muted-foreground truncate tracking-wide leading-relaxed pr-2">
            {conversation.type === 'group' && <HiUserGroup className="w-3 h-3 inline mr-1 opacity-60" />}
            {conversation.lastMessage}
          </p>
          {conversation.unreadCount > 0 && (
            <Badge className="bg-primary text-primary-foreground text-xs px-1.5 py-0 min-w-[20px] h-5 flex items-center justify-center flex-shrink-0">
              {conversation.unreadCount}
            </Badge>
          )}
        </div>
      </div>
      {conversation.isPinned && (
        <div className="absolute top-2 right-2">
          <div className="w-1.5 h-1.5 bg-primary/40 rounded-full" />
        </div>
      )}
    </button>
  )
}

// ─── AI Panel ────────────────────────────────────────────────────────────────

function AIAssistantPanel({
  isOpen,
  onClose,
  conversation,
  onUseMessage,
  useSampleData,
}: {
  isOpen: boolean
  onClose: () => void
  conversation: Conversation | null
  onUseMessage: (msg: string) => void
  useSampleData: boolean
}) {
  const [activeTab, setActiveTab] = useState('summary')
  const [summary, setSummary] = useState('')
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState('')
  const [composedMessage, setComposedMessage] = useState('')
  const [composeLoading, setComposeLoading] = useState(false)
  const [composeError, setComposeError] = useState('')
  const [composeIntent, setComposeIntent] = useState('')
  const [panelActiveAgent, setPanelActiveAgent] = useState<string | null>(null)

  const handleSummarize = useCallback(async () => {
    if (!conversation) return

    if (useSampleData) {
      setSummary(createSampleSummary())
      return
    }

    setSummaryLoading(true)
    setSummaryError('')
    setPanelActiveAgent(CHAT_ASSISTANT_AGENT_ID)

    const messages = Array.isArray(conversation?.messages) ? conversation.messages : []
    const messageText = messages
      .map(m => `${m.senderId === 'me' ? 'Me' : getSenderName(m.senderId)}: ${m.text}`)
      .join('\n')

    const result = await callAIAgent(
      `Please summarize this conversation:\n${messageText}`,
      CHAT_ASSISTANT_AGENT_ID
    )

    if (result.success && result.response?.result) {
      const data = result.response.result as AgentResponseData
      setSummary(typeof data?.summary === 'string' && data.summary ? data.summary : (typeof data?.composed_message === 'string' && data.composed_message ? data.composed_message : JSON.stringify(data)))
    } else {
      setSummaryError(result.error ?? 'Failed to generate summary. Please try again.')
    }
    setSummaryLoading(false)
    setPanelActiveAgent(null)
  }, [conversation, useSampleData])

  const handleCompose = useCallback(async () => {
    if (!conversation || !composeIntent.trim()) return

    if (useSampleData) {
      setComposedMessage(createSampleCompose())
      return
    }

    setComposeLoading(true)
    setComposeError('')
    setPanelActiveAgent(CHAT_ASSISTANT_AGENT_ID)

    const messages = Array.isArray(conversation?.messages) ? conversation.messages : []
    const recentMessages = messages.slice(-5)
      .map(m => `${m.senderId === 'me' ? 'Me' : getSenderName(m.senderId)}: ${m.text}`)
      .join('\n')

    const result = await callAIAgent(
      `Help me compose a message. My intent: "${composeIntent}". Recent conversation:\n${recentMessages}`,
      CHAT_ASSISTANT_AGENT_ID
    )

    if (result.success && result.response?.result) {
      const data = result.response.result as AgentResponseData
      setComposedMessage(typeof data?.composed_message === 'string' && data.composed_message ? data.composed_message : (typeof data?.summary === 'string' && data.summary ? data.summary : JSON.stringify(data)))
    } else {
      setComposeError(result.error ?? 'Failed to compose message. Please try again.')
    }
    setComposeLoading(false)
    setPanelActiveAgent(null)
  }, [conversation, composeIntent, useSampleData])

  if (!isOpen) return null

  return (
    <div className="w-full md:w-[360px] h-full bg-card border-l border-border flex flex-col flex-shrink-0">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <RiRobot2Line className="w-5 h-5 text-primary" />
          <h3 className="font-serif font-light text-sm tracking-widest uppercase text-foreground">AI Assistant</h3>
        </div>
        <button onClick={onClose} className="p-1.5 hover:bg-secondary transition-colors">
          <IoClose className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="mx-5 mt-4 bg-secondary">
          <TabsTrigger value="summary" className="flex-1 text-xs tracking-widest uppercase font-light">Summarize</TabsTrigger>
          <TabsTrigger value="compose" className="flex-1 text-xs tracking-widest uppercase font-light">Compose</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="flex-1 overflow-hidden flex flex-col px-5 py-4 gap-4">
          <p className="text-xs text-muted-foreground tracking-wide leading-relaxed font-light">
            Generate an AI-powered summary of the current conversation.
          </p>
          <Button onClick={handleSummarize} disabled={summaryLoading || !conversation} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 tracking-wider uppercase text-xs font-light h-10">
            {summaryLoading ? (
              <span className="flex items-center gap-2">
                <HiSparkles className="w-4 h-4 animate-pulse" />
                Analyzing...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <HiSparkles className="w-4 h-4" />
                Summarize Chat
              </span>
            )}
          </Button>
          {summaryError && (
            <div className="bg-destructive/10 border border-destructive/30 p-3">
              <p className="text-xs text-destructive font-light tracking-wide">{summaryError}</p>
              <button onClick={handleSummarize} className="text-xs text-destructive underline mt-1 font-light">Retry</button>
            </div>
          )}
          {summary && (
            <ScrollArea className="flex-1">
              <div className="bg-secondary/50 border border-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <BsRobot className="w-4 h-4 text-primary" />
                  <span className="text-xs tracking-widest uppercase text-muted-foreground font-light">Summary</span>
                </div>
                {renderMarkdown(summary)}
              </div>
            </ScrollArea>
          )}
        </TabsContent>

        <TabsContent value="compose" className="flex-1 overflow-hidden flex flex-col px-5 py-4 gap-4">
          <p className="text-xs text-muted-foreground tracking-wide leading-relaxed font-light">
            Describe what you want to say and AI will draft it for you.
          </p>
          <Textarea
            value={composeIntent}
            onChange={(e) => setComposeIntent(e.target.value)}
            placeholder="e.g., Accept the meeting and confirm the time"
            className="bg-secondary border-border text-foreground text-sm font-light tracking-wide placeholder:text-muted-foreground resize-none"
            rows={3}
          />
          <Button onClick={handleCompose} disabled={composeLoading || !composeIntent.trim() || !conversation} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 tracking-wider uppercase text-xs font-light h-10">
            {composeLoading ? (
              <span className="flex items-center gap-2">
                <FiEdit3 className="w-4 h-4 animate-pulse" />
                Drafting...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <FiEdit3 className="w-4 h-4" />
                Help Me Write
              </span>
            )}
          </Button>
          {composeError && (
            <div className="bg-destructive/10 border border-destructive/30 p-3">
              <p className="text-xs text-destructive font-light tracking-wide">{composeError}</p>
              <button onClick={handleCompose} className="text-xs text-destructive underline mt-1 font-light">Retry</button>
            </div>
          )}
          {composedMessage && (
            <ScrollArea className="flex-1">
              <div className="bg-secondary/50 border border-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <BsRobot className="w-4 h-4 text-primary" />
                  <span className="text-xs tracking-widest uppercase text-muted-foreground font-light">Drafted Message</span>
                </div>
                <p className="text-sm font-light tracking-wide leading-relaxed text-foreground">{composedMessage}</p>
                <Button
                  onClick={() => {
                    onUseMessage(composedMessage)
                    setComposedMessage('')
                    setComposeIntent('')
                  }}
                  className="w-full mt-4 bg-primary/20 text-primary hover:bg-primary/30 tracking-wider uppercase text-xs font-light h-9"
                >
                  Use This Message
                </Button>
              </div>
            </ScrollArea>
          )}
        </TabsContent>
      </Tabs>

      <div className="px-5 py-3 border-t border-border">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${panelActiveAgent ? 'bg-primary animate-pulse' : 'bg-emerald-500'}`} />
          <span className="text-xs text-muted-foreground font-light tracking-wide">
            {panelActiveAgent ? 'Processing...' : 'Chat Assistant Agent Ready'}
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── Group Management Modal ──────────────────────────────────────────────────

function GroupManagementModal({
  isOpen,
  onClose,
  conversation,
  onUpdateConversation,
}: {
  isOpen: boolean
  onClose: () => void
  conversation: Conversation | null
  onUpdateConversation: (conv: Conversation) => void
}) {
  const [editingName, setEditingName] = useState(false)
  const [groupName, setGroupName] = useState('')

  useEffect(() => {
    if (conversation) {
      setGroupName(conversation.name)
    }
  }, [conversation])

  if (!conversation) return null

  const members = Array.isArray(conversation?.members) ? conversation.members : []

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-card border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif font-light tracking-widest uppercase text-sm">Group Info</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-2">
          <div className="flex items-center gap-4">
            <AvatarCircle avatar={conversation.avatar} size="lg" />
            <div className="flex-1">
              {editingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="bg-secondary border-border text-foreground text-sm h-9 font-light tracking-wide"
                  />
                  <button onClick={() => {
                    onUpdateConversation({ ...conversation, name: groupName })
                    setEditingName(false)
                  }} className="p-1.5 hover:bg-secondary transition-colors">
                    <IoCheckmark className="w-4 h-4 text-primary" />
                  </button>
                  <button onClick={() => {
                    setGroupName(conversation.name)
                    setEditingName(false)
                  }} className="p-1.5 hover:bg-secondary transition-colors">
                    <FiX className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-foreground font-light tracking-wider">{conversation.name}</span>
                  <button onClick={() => setEditingName(true)} className="p-1 hover:bg-secondary transition-colors">
                    <IoPencil className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </div>
              )}
              <p className="text-xs text-muted-foreground tracking-wide font-light mt-1">
                {members.length} members
              </p>
            </div>
          </div>

          <Separator className="bg-border" />

          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs tracking-widest uppercase text-muted-foreground font-light">Members</span>
              <button className="flex items-center gap-1.5 text-xs text-primary tracking-wider font-light hover:text-accent transition-colors">
                <IoPersonAdd className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-3 px-3 py-2.5 hover:bg-secondary/50 transition-colors">
                <AvatarCircle avatar="ME" online={true} size="sm" />
                <span className="text-sm font-light tracking-wide text-foreground flex-1">You</span>
                <Badge className="bg-primary/20 text-primary text-xs font-light px-2">Admin</Badge>
              </div>
              {members.map((member) => (
                <div key={member.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-secondary/50 transition-colors group">
                  <AvatarCircle avatar={member.avatar} online={member.online} size="sm" />
                  <span className="text-sm font-light tracking-wide text-foreground flex-1">{member.name}</span>
                  <button className="p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-secondary">
                    <FiX className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <Separator className="bg-border" />

          <div className="space-y-1">
            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-light tracking-wide text-muted-foreground hover:bg-secondary/50 transition-colors">
              <IoVolumeOff className="w-4 h-4" />
              {conversation.isMuted ? 'Unmute Notifications' : 'Mute Notifications'}
            </button>
            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-light tracking-wide text-destructive hover:bg-destructive/10 transition-colors">
              <IoExitOutline className="w-4 h-4" />
              Leave Group
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── New Chat / Group Dialog ─────────────────────────────────────────────────

function NewChatDialog({
  isOpen,
  onClose,
  mode,
  conversations,
  onCreateConversation,
}: {
  isOpen: boolean
  onClose: () => void
  mode: 'direct' | 'group'
  conversations: Conversation[]
  onCreateConversation: (conv: Conversation) => void
}) {
  const [selectedContacts, setSelectedContacts] = useState<string[]>([])
  const [groupName, setGroupName] = useState('')
  const [search, setSearch] = useState('')

  const filteredContacts = useMemo(() => {
    return CONTACTS.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase())
    )
  }, [search])

  const toggleContact = (id: string) => {
    if (mode === 'direct') {
      setSelectedContacts([id])
    } else {
      setSelectedContacts(prev =>
        prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
      )
    }
  }

  const handleCreate = () => {
    if (selectedContacts.length === 0) return

    const members = CONTACTS.filter(c => selectedContacts.includes(c.id))

    if (mode === 'direct') {
      const contact = members[0]
      if (!contact) return
      const existing = conversations.find(c => c.type === 'direct' && Array.isArray(c?.members) && c.members[0]?.id === contact.id)
      if (existing) {
        onClose()
        return
      }
      const newConv: Conversation = {
        id: `conv_new_${Date.now()}`,
        type: 'direct',
        name: contact.name,
        avatar: contact.avatar,
        members: [contact],
        messages: [],
        unreadCount: 0,
        lastMessage: '',
        lastMessageTime: 'Now',
      }
      onCreateConversation(newConv)
    } else {
      const name = groupName.trim() || members.map(m => m.name.split(' ')[0]).join(', ')
      const avatar = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
      const newConv: Conversation = {
        id: `conv_new_${Date.now()}`,
        type: 'group',
        name,
        avatar,
        members,
        messages: [],
        unreadCount: 0,
        lastMessage: '',
        lastMessageTime: 'Now',
      }
      onCreateConversation(newConv)
    }

    setSelectedContacts([])
    setGroupName('')
    setSearch('')
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { onClose(); setSelectedContacts([]); setGroupName(''); setSearch('') } }}>
      <DialogContent className="bg-card border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif font-light tracking-widest uppercase text-sm">
            {mode === 'direct' ? 'New Conversation' : 'New Group'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {mode === 'group' && (
            <div>
              <Label className="text-xs tracking-widest uppercase text-muted-foreground font-light">Group Name</Label>
              <Input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name"
                className="mt-1.5 bg-secondary border-border text-foreground text-sm font-light tracking-wide placeholder:text-muted-foreground"
              />
            </div>
          )}
          <div>
            <Label className="text-xs tracking-widest uppercase text-muted-foreground font-light">
              {mode === 'direct' ? 'Select Contact' : 'Select Members'}
            </Label>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts..."
              className="mt-1.5 bg-secondary border-border text-foreground text-sm font-light tracking-wide placeholder:text-muted-foreground"
            />
          </div>
          <ScrollArea className="h-[240px]">
            <div className="space-y-1">
              {filteredContacts.map((contact) => {
                const isSelected = selectedContacts.includes(contact.id)
                return (
                  <button key={contact.id} onClick={() => toggleContact(contact.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 transition-colors ${isSelected ? 'bg-primary/10 border border-primary/30' : 'hover:bg-secondary/50 border border-transparent'}`}>
                    <AvatarCircle avatar={contact.avatar} online={contact.online} size="sm" />
                    <span className="text-sm font-light tracking-wide text-foreground flex-1 text-left">{contact.name}</span>
                    {isSelected && <IoCheckmark className="w-4 h-4 text-primary" />}
                  </button>
                )
              })}
            </div>
          </ScrollArea>
          <Button onClick={handleCreate} disabled={selectedContacts.length === 0} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 tracking-wider uppercase text-xs font-light h-10">
            {mode === 'direct' ? 'Start Conversation' : `Create Group (${selectedContacts.length})`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Page Component ─────────────────────────────────────────────────────

export default function Page() {
  const [conversations, setConversations] = useState<Conversation[]>(() => createInitialConversations())
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [messageInput, setMessageInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showSidebar, setShowSidebar] = useState(true)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [showGroupInfo, setShowGroupInfo] = useState(false)
  const [showNewChat, setShowNewChat] = useState(false)
  const [newChatMode, setNewChatMode] = useState<'direct' | 'group'>('direct')
  const [showNewMenu, setShowNewMenu] = useState(false)
  const [useSampleData, setUseSampleData] = useState(false)

  const [smartReplies, setSmartReplies] = useState<string[]>([])
  const [smartReplyLoading, setSmartReplyLoading] = useState(false)
  const [smartReplyError, setSmartReplyError] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; messageId: string } | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const activeConversation = useMemo(() => {
    return conversations.find(c => c.id === activeConvId) ?? null
  }, [conversations, activeConvId])

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations
    const q = searchQuery.toLowerCase()
    return conversations.filter(c =>
      c.name.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q)
    )
  }, [conversations, searchQuery])

  const pinnedConversations = useMemo(() => {
    return filteredConversations.filter(c => c.isPinned)
  }, [filteredConversations])

  const unpinnedConversations = useMemo(() => {
    return filteredConversations.filter(c => !c.isPinned)
  }, [filteredConversations])

  const currentMessages = useMemo(() => {
    return Array.isArray(activeConversation?.messages) ? activeConversation.messages : []
  }, [activeConversation])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [currentMessages.length])

  // Close new menu on outside click
  useEffect(() => {
    if (!showNewMenu) return
    function handleClick() { setShowNewMenu(false) }
    const timer = setTimeout(() => {
      document.addEventListener('click', handleClick)
    }, 0)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('click', handleClick)
    }
  }, [showNewMenu])

  const handleConvSelect = useCallback((convId: string) => {
    setActiveConvId(convId)
    setSmartReplies([])
    setSmartReplyError('')
    setConversations(prev => prev.map(c =>
      c.id === convId ? { ...c, unreadCount: 0 } : c
    ))
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setShowSidebar(false)
    }
  }, [])

  const handleSendMessage = useCallback(() => {
    if (!messageInput.trim() || !activeConvId) return
    const now = new Date()
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const newMessage: Message = {
      id: `m_${Date.now()}`,
      senderId: 'me',
      text: messageInput.trim(),
      timestamp: timeStr,
      status: 'sent',
    }
    setConversations(prev => prev.map(c =>
      c.id === activeConvId
        ? {
            ...c,
            messages: [...c.messages, newMessage],
            lastMessage: newMessage.text,
            lastMessageTime: newMessage.timestamp,
          }
        : c
    ))
    setMessageInput('')
    setSmartReplies([])
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }, [messageInput, activeConvId])

  const handleSmartReply = useCallback(async () => {
    if (!activeConversation) return

    if (useSampleData) {
      setSmartReplies(createSampleSmartReplies())
      return
    }

    setSmartReplyLoading(true)
    setSmartReplyError('')
    setActiveAgentId(CHAT_ASSISTANT_AGENT_ID)

    const messages = Array.isArray(activeConversation?.messages) ? activeConversation.messages : []
    const recentMessages = messages.slice(-10)
      .map(m => `${m.senderId === 'me' ? 'Me' : getSenderName(m.senderId)}: ${m.text}`)
      .join('\n')

    const result = await callAIAgent(
      `Based on this conversation, suggest 3 smart replies:\n${recentMessages}`,
      CHAT_ASSISTANT_AGENT_ID
    )

    if (result.success && result.response?.result) {
      const data = result.response.result as AgentResponseData
      if (Array.isArray(data?.suggestions)) {
        setSmartReplies(data.suggestions)
      } else if (typeof data?.composed_message === 'string' && data.composed_message) {
        setSmartReplies([data.composed_message])
      } else {
        setSmartReplies([])
        setSmartReplyError('No suggestions returned.')
      }
    } else {
      setSmartReplyError(result.error ?? 'Failed to get suggestions. Please try again.')
    }
    setSmartReplyLoading(false)
    setActiveAgentId(null)
  }, [activeConversation, useSampleData])

  const handleUseAIMessage = useCallback((msg: string) => {
    setMessageInput(msg)
    textareaRef.current?.focus()
  }, [])

  const handleDeleteMessage = useCallback((messageId: string) => {
    if (!activeConvId) return
    setConversations(prev => prev.map(c =>
      c.id === activeConvId
        ? { ...c, messages: Array.isArray(c?.messages) ? c.messages.filter(m => m.id !== messageId) : [] }
        : c
    ))
    setContextMenu(null)
  }, [activeConvId])

  const handleCopyMessage = useCallback((messageId: string) => {
    if (!activeConversation) return
    const msgs = Array.isArray(activeConversation?.messages) ? activeConversation.messages : []
    const msg = msgs.find(m => m.id === messageId)
    if (msg) {
      navigator.clipboard.writeText(msg.text).catch(() => {})
    }
    setContextMenu(null)
  }, [activeConversation])

  const handleContextMenu = useCallback((e: React.MouseEvent, messageId: string) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, messageId })
  }, [])

  const handleCreateConversation = useCallback((conv: Conversation) => {
    setConversations(prev => [conv, ...prev])
    setActiveConvId(conv.id)
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setShowSidebar(false)
    }
  }, [])

  const handleUpdateConversation = useCallback((updated: Conversation) => {
    setConversations(prev => prev.map(c => c.id === updated.id ? updated : c))
  }, [])

  const handleTextareaChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessageInput(e.target.value)
    const el = e.target
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }, [handleSendMessage])

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground flex overflow-hidden">
        {/* ─── Left Sidebar ─── */}
        <div className={`${showSidebar ? 'flex' : 'hidden'} md:flex flex-col w-full md:w-[340px] lg:w-[380px] bg-card border-r border-border flex-shrink-0 h-full`}>
          {/* Header */}
          <div className="px-5 py-5 border-b border-border">
            <div className="flex items-center justify-between mb-5">
              <h1 className="font-serif font-light text-xl tracking-widest text-primary">
                ChatConnect
              </h1>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground tracking-wide font-light">Sample</Label>
                  <Switch checked={useSampleData} onCheckedChange={setUseSampleData} />
                </div>
                <div className="relative">
                  <button onClick={(e) => { e.stopPropagation(); setShowNewMenu(!showNewMenu) }} className="p-2 hover:bg-secondary transition-colors">
                    <IoAdd className="w-5 h-5 text-primary" />
                  </button>
                  {showNewMenu && (
                    <div className="absolute right-0 top-full mt-1 bg-popover border border-border shadow-lg py-1 min-w-[180px] z-50">
                      <button onClick={() => { setNewChatMode('direct'); setShowNewChat(true); setShowNewMenu(false) }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-light tracking-wide hover:bg-secondary transition-colors text-foreground">
                        <IoChatbubbles className="w-4 h-4 text-muted-foreground" />
                        New Chat
                      </button>
                      <button onClick={() => { setNewChatMode('group'); setShowNewChat(true); setShowNewMenu(false) }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-light tracking-wide hover:bg-secondary transition-colors text-foreground">
                        <IoPeople className="w-4 h-4 text-muted-foreground" />
                        New Group
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="relative">
              <IoSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="pl-10 bg-secondary border-border text-foreground text-sm font-light tracking-wide placeholder:text-muted-foreground h-10"
              />
            </div>
          </div>

          {/* Conversation List */}
          <ScrollArea className="flex-1">
            {pinnedConversations.length > 0 && (
              <div>
                <div className="px-5 py-2 mt-2">
                  <span className="text-xs tracking-widest uppercase text-muted-foreground font-light">Pinned</span>
                </div>
                {pinnedConversations.map(conv => (
                  <ConversationItem
                    key={conv.id}
                    conversation={conv}
                    isActive={conv.id === activeConvId}
                    onClick={() => handleConvSelect(conv.id)}
                  />
                ))}
              </div>
            )}

            {unpinnedConversations.length > 0 && (
              <div>
                {pinnedConversations.length > 0 && (
                  <div className="px-5 py-2 mt-1">
                    <span className="text-xs tracking-widest uppercase text-muted-foreground font-light">Recent</span>
                  </div>
                )}
                {unpinnedConversations.map(conv => (
                  <ConversationItem
                    key={conv.id}
                    conversation={conv}
                    isActive={conv.id === activeConvId}
                    onClick={() => handleConvSelect(conv.id)}
                  />
                ))}
              </div>
            )}

            {filteredConversations.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 px-8">
                <IoSearch className="w-10 h-10 text-muted-foreground/30 mb-4" />
                <p className="text-sm text-muted-foreground font-light tracking-wide text-center">
                  No conversations found
                </p>
              </div>
            )}
          </ScrollArea>

          {/* Agent Status */}
          <div className="px-5 py-3 border-t border-border">
            <div className="flex items-center gap-2">
              <RiRobot2Line className="w-4 h-4 text-primary/60" />
              <span className="text-xs text-muted-foreground font-light tracking-wide">Chat Assistant Agent</span>
              <div className={`w-1.5 h-1.5 rounded-full ml-auto ${activeAgentId ? 'bg-primary animate-pulse' : 'bg-emerald-500/60'}`} />
            </div>
          </div>
        </div>

        {/* ─── Center Panel: Chat Window ─── */}
        <div className="flex-1 flex flex-col h-full min-w-0">
          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-card/50 flex-shrink-0">
                <div className="flex items-center gap-4">
                  <button onClick={() => { setShowSidebar(true); setActiveConvId(null) }} className="md:hidden p-1 hover:bg-secondary transition-colors">
                    <IoChevronBack className="w-5 h-5 text-foreground" />
                  </button>
                  <AvatarCircle
                    avatar={activeConversation.avatar}
                    online={activeConversation.type === 'direct' ? activeConversation.members[0]?.online : undefined}
                  />
                  <div>
                    <h2 className="text-sm font-light tracking-wider text-foreground">{activeConversation.name}</h2>
                    <p className="text-xs text-muted-foreground font-light tracking-wide">
                      {activeConversation.type === 'direct'
                        ? (activeConversation.members[0]?.online ? 'Online' : `Last seen ${activeConversation.members[0]?.lastSeen ?? 'recently'}`)
                        : `${(Array.isArray(activeConversation?.members) ? activeConversation.members.length : 0)} members`
                      }
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setShowAIPanel(!showAIPanel)} className={`p-2.5 transition-colors ${showAIPanel ? 'bg-primary/20 text-primary' : 'hover:bg-secondary text-muted-foreground'}`}>
                    <RiRobot2Line className="w-5 h-5" />
                  </button>
                  {activeConversation.type === 'group' && (
                    <button onClick={() => setShowGroupInfo(true)} className="p-2.5 hover:bg-secondary transition-colors text-muted-foreground">
                      <IoPeople className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Messages Area */}
              <ScrollArea className="flex-1 bg-background">
                <div className="px-5 py-4 space-y-4 min-h-full">
                  {currentMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20">
                      <IoChatbubbles className="w-12 h-12 text-muted-foreground/20 mb-4" />
                      <p className="text-sm text-muted-foreground font-light tracking-wider">Start your first conversation</p>
                      <p className="text-xs text-muted-foreground/60 font-light tracking-wide mt-1">Send a message to get started</p>
                    </div>
                  )}
                  {currentMessages.map((message) => {
                    const isMine = message.senderId === 'me'
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        onContextMenu={(e) => handleContextMenu(e, message.id)}
                      >
                        <div className={`flex items-end gap-2 max-w-[75%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                          {!isMine && activeConversation.type === 'group' && (
                            <AvatarCircle avatar={CONTACTS.find(c => c.id === message.senderId)?.avatar ?? '??'} size="sm" />
                          )}
                          <div>
                            {!isMine && activeConversation.type === 'group' && (
                              <p className="text-xs text-primary/80 font-light tracking-wide mb-1 px-1">
                                {getSenderName(message.senderId)}
                              </p>
                            )}
                            <div className={`px-4 py-3 ${isMine ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-foreground'}`}>
                              <p className="text-sm font-light tracking-wide leading-relaxed">{message.text}</p>
                            </div>
                            <div className={`flex items-center gap-1.5 mt-1 px-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                              <span className="text-xs text-muted-foreground/60 font-light tracking-wide">{message.timestamp}</span>
                              {isMine && (
                                <BsCheck2All className={`w-3.5 h-3.5 ${message.status === 'read' ? 'text-primary' : 'text-muted-foreground/40'}`} />
                              )}
                              {message.isAISuggestion && (
                                <HiSparkles className="w-3 h-3 text-primary/60" />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Smart Replies */}
              {(smartReplies.length > 0 || smartReplyLoading || smartReplyError) && (
                <div className="px-5 py-3 border-t border-border bg-card/30 flex-shrink-0">
                  {smartReplyLoading && (
                    <div className="flex items-center gap-2 py-1">
                      <HiSparkles className="w-4 h-4 text-primary animate-pulse" />
                      <span className="text-xs text-muted-foreground font-light tracking-wider animate-pulse">Generating smart replies...</span>
                    </div>
                  )}
                  {smartReplyError && !smartReplyLoading && (
                    <div className="flex items-center gap-2 py-1">
                      <span className="text-xs text-destructive font-light tracking-wide">{smartReplyError}</span>
                      <button onClick={handleSmartReply} className="text-xs text-destructive underline font-light">Retry</button>
                      <button onClick={() => { setSmartReplyError(''); setSmartReplies([]) }} className="ml-auto p-1 hover:bg-secondary transition-colors">
                        <FiX className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                    </div>
                  )}
                  {smartReplies.length > 0 && !smartReplyLoading && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <HiSparkles className="w-3.5 h-3.5 text-primary" />
                          <span className="text-xs tracking-widest uppercase text-muted-foreground font-light">Smart Replies</span>
                        </div>
                        <button onClick={() => setSmartReplies([])} className="p-1 hover:bg-secondary transition-colors">
                          <FiX className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {smartReplies.map((reply, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              setMessageInput(reply)
                              textareaRef.current?.focus()
                            }}
                            className="px-3 py-2 bg-secondary border border-border text-sm font-light tracking-wide text-foreground hover:bg-primary/10 hover:border-primary/30 transition-all duration-200 text-left max-w-full"
                          >
                            {reply}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Message Input */}
              <div className="px-5 py-4 border-t border-border bg-card/50 flex-shrink-0">
                <div className="flex items-end gap-3">
                  <button
                    onClick={handleSmartReply}
                    disabled={smartReplyLoading}
                    className="p-2.5 hover:bg-primary/10 transition-colors text-primary flex-shrink-0 mb-0.5"
                    title="Smart Reply"
                  >
                    <IoSparkles className={`w-5 h-5 ${smartReplyLoading ? 'animate-pulse' : ''}`} />
                  </button>
                  <textarea
                    ref={textareaRef}
                    value={messageInput}
                    onChange={handleTextareaChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message..."
                    rows={1}
                    className="flex-1 bg-secondary border border-border text-foreground text-sm font-light tracking-wide placeholder:text-muted-foreground px-4 py-2.5 resize-none focus:outline-none focus:ring-1 focus:ring-ring min-h-[40px] max-h-[120px] leading-relaxed"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim()}
                    className={`p-2.5 flex-shrink-0 mb-0.5 transition-all duration-200 ${messageInput.trim() ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-secondary text-muted-foreground'}`}
                  >
                    <IoSend className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center bg-background">
              <div className="text-center max-w-sm px-8">
                <IoChatbubbles className="w-16 h-16 text-primary/20 mx-auto mb-6" />
                <h2 className="font-serif font-light text-xl tracking-widest text-foreground mb-3">ChatConnect</h2>
                <p className="text-sm text-muted-foreground font-light tracking-wide leading-relaxed mb-6">
                  Select a conversation from the sidebar or start a new chat to begin messaging.
                </p>
                <div className="flex flex-col gap-3">
                  <Button onClick={() => { setNewChatMode('direct'); setShowNewChat(true) }} className="bg-primary text-primary-foreground hover:bg-primary/90 tracking-wider uppercase text-xs font-light h-10">
                    <IoChatbubbles className="w-4 h-4 mr-2" />
                    New Conversation
                  </Button>
                  <Button onClick={() => { setNewChatMode('group'); setShowNewChat(true) }} variant="outline" className="border-border text-foreground hover:bg-secondary tracking-wider uppercase text-xs font-light h-10">
                    <IoPeople className="w-4 h-4 mr-2" />
                    New Group
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ─── Right Panel: AI Assistant ─── */}
        <AIAssistantPanel
          isOpen={showAIPanel}
          onClose={() => setShowAIPanel(false)}
          conversation={activeConversation}
          onUseMessage={handleUseAIMessage}
          useSampleData={useSampleData}
        />

        {/* Context Menu */}
        {contextMenu && (
          <MessageContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onCopy={() => handleCopyMessage(contextMenu.messageId)}
            onDelete={() => handleDeleteMessage(contextMenu.messageId)}
            onClose={() => setContextMenu(null)}
          />
        )}

        {/* Modals */}
        <GroupManagementModal
          isOpen={showGroupInfo}
          onClose={() => setShowGroupInfo(false)}
          conversation={activeConversation}
          onUpdateConversation={handleUpdateConversation}
        />

        <NewChatDialog
          isOpen={showNewChat}
          onClose={() => setShowNewChat(false)}
          mode={newChatMode}
          conversations={conversations}
          onCreateConversation={handleCreateConversation}
        />
      </div>
    </ErrorBoundary>
  )
}
