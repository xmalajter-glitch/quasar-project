import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'channels'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('channel_name').notNullable().unique()
      table.boolean('is_private').notNullable().defaultTo(false)
      table.integer('admin_id').notNullable().unsigned().references('users.id').onDelete('CASCADE')
      table.timestamp('last_activity_at').defaultTo(this.now()) // Pre kontrolu 30 dní
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}