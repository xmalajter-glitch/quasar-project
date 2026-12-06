import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'kick_votes'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('channel_id').notNullable().unsigned().references('channels.id').onDelete('CASCADE')
      table.integer('target_id').notNullable().unsigned().references('users.id').onDelete('CASCADE')
      table.integer('voter_id').notNullable().unsigned().references('users.id').onDelete('CASCADE')
      table.timestamp('created_at').notNullable()

      // Jeden clen moze hlasovat za vyhodenie daneho pouzivatela iba raz
      table.unique(['channel_id', 'target_id', 'voter_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
