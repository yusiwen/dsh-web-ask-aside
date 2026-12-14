import { describe, expect, it } from 'vitest'
import { FixedChatView, SideAskConversationPanel } from '../../src/client/conversation.tsx'

describe('embedded side conversation', () => {
  it('supplies the workspace handler DSH 0.3.x requires on Conversation content', () => {
    const calls: {
      readonly name: string
      readonly owner: Record<string, unknown>
      readonly options: Record<string, unknown>
    }[] = []
    const openWorkspace = async (): Promise<void> => {}
    const element = SideAskConversationPanel({
      renderFactorySlot: (name, owner, options) => {
        calls.push({ name, owner, options })
        return null
      },
      openWorkspace,
    })
    expect(element).toBeTruthy()
    expect(calls).toEqual([
      {
        name: 'conversation.content',
        owner: { variant: 'embedded', phase: 'active', hero: false, onWorkspaceSelected: openWorkspace },
        options: { slots: { views: FixedChatView } },
      },
    ])
  })

  it('selects the chat view for the embedded conversation', () => {
    const rendered: { readonly name: string; readonly props?: Record<string, unknown> }[] = []
    const element = FixedChatView({
      renderSlot: (name, props) => {
        rendered.push(props === undefined ? { name } : { name, props })
        return null
      },
    })
    expect(element).toBeTruthy()
    expect(rendered).toEqual([{ name: 'conversation.session', props: { view: 'chat' } }])
  })
})
