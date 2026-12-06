import vine, { SimpleMessagesProvider } from '@vinejs/vine'

// No whitespace: commands split arguments on spaces. Max 255 = varchar column size.
export const joinChannelValidator = vine.create({
  channelName: vine.string().trim().minLength(1).maxLength(255).regex(/^\S+$/),
  isPrivate: vine.boolean().optional(),
})

joinChannelValidator.messagesProvider = new SimpleMessagesProvider({
  'channelName.required': 'Channel name is required.',
  'channelName.minLength': 'Channel name is required.',
  'channelName.maxLength': 'Channel name can be at most {{ max }} characters long.',
  'channelName.regex': 'Channel name cannot contain spaces.',
})
