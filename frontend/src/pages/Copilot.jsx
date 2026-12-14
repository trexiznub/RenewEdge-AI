import { PageHeader } from '../components/ui'
import ChatPanel from '../dashboard/ChatPanel'

export default function Copilot() {
  return (
    <>
      <PageHeader title="AI Copilot" subtitle="Ask operational questions in plain language. Every answer is calculated from the data you've loaded." />
      <ChatPanel />
    </>
  )
}
