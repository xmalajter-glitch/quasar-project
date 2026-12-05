import vine, { SimpleMessagesProvider } from '@vinejs/vine'

/**
 * Validator pre novu spravu v kanali
 */
export const messageValidator = vine.create({
  content: vine.string().trim().minLength(1).maxLength(2000),
})

messageValidator.messagesProvider = new SimpleMessagesProvider({
  'content.required': 'The message cannot be empty.',
  'content.string': 'The message must be text.',
  'content.minLength': 'The message cannot be empty.',
  'content.maxLength': 'The message can be at most {{ max }} characters long.',
})
