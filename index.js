const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder,
  SlashCommandBuilder,
  REST,
  Routes,
  PermissionFlagsBits
} = require('discord.js');

const BOT_TOKEN = process.env.BOT_TOKEN || 'MTU3NjUzMDcyNzQ1MTc1NDU4OQ.GrcGe5._fGlu166PXgm1N3mW0yw2IVL-_8PVBzp4tvZw0';
const CLIENT_ID = process.env.CLIENT_ID || '1576530727451754589';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Blackmart33';
const PORT = process.env.PORT || 3000;

const DATA_FILE = path.join(__dirname, 'data.json');
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ resignations: [], vacations: [] }, null, 2));
}
const readData = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeData = (d) => fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));

const app = express();
app.use(cors());
app.use(express.json());
app.get('/', (req, res) => res.send('Black Market API Online'));

app.post('/api/requests', (req, res) => {
  if (req.body?.password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong password' });
  res.json(readData());
});

app.post('/api/accept', (req, res) => {
  const { password, type, id } = req.body || {};
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong password' });
  const data = readData();
  const item = data[type]?.find(x => x.id === id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = 'accepted';
  writeData(data);
  res.json({ success: true, item });
});

app.listen(PORT, () => console.log(`Server running on ${PORT}`));

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);
  const commands = [
    new SlashCommandBuilder()
      .setName('setup-panel')
      .setDescription('إرسال لوحة الاستقالة والإجازة')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  ].map(c => c.toJSON());

  const rest = new REST({ version: '10' }).setToken(BOT_TOKEN);
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isChatInputCommand() && interaction.commandName === 'setup-panel') {
    const embed = new EmbedBuilder()
      .setTitle('BLACK MARKET — الاستقالات والإجازات')
      .setDescription('اختر نوع الطلب من الأزرار بالأسفل.')
      .setColor(0x050505);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('res_btn').setLabel('استقالة').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('vac_btn').setLabel('إجازة').setStyle(ButtonStyle.Secondary)
    );
    return interaction.reply({ embeds: [embed], components: [row] });
  }

  if (interaction.isButton() && interaction.customId === 'res_btn') {
    const modal = new ModalBuilder().setCustomId('res_modal').setTitle('طلب استقالة — Black Market');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('reason').setLabel('السبب (مثال: بروح عسكرية)').setStyle(TextInputStyle.Paragraph).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('gameId').setLabel('الآيدي باللعبة').setStyle(TextInputStyle.Short).setRequired(true)
      )
    );
    return interaction.showModal(modal);
  }

  if (interaction.isButton() && interaction.customId === 'vac_btn') {
    const modal = new ModalBuilder().setCustomId('vac_modal').setTitle('طلب إجازة — Black Market');
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('duration').setLabel('مدة الإجازة').setStyle(TextInputStyle.Short).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('reason').setLabel('السبب').setStyle(TextInputStyle.Paragraph).setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('gameId').setLabel('الآيدي باللعبة').setStyle(TextInputStyle.Short).setRequired(true)
      )
    );
    return interaction.showModal(modal);
  }

  if (interaction.isModalSubmit() && interaction.customId === 'res_modal') {
    const data = readData();
    data.resignations.unshift({
      id: Date.now().toString(),
      discordUser: interaction.user.username,
      discordId: interaction.user.id,
      reason: interaction.fields.getTextInputValue('reason').trim(),
      gameId: interaction.fields.getTextInputValue('gameId').trim(),
      status: 'pending'
    });
    writeData(data);
    return interaction.reply({ content: '✅ تم إرسال طلب الاستقالة بنجاح.', ephemeral: true });
  }

  if (interaction.isModalSubmit() && interaction.customId === 'vac_modal') {
    const data = readData();
    data.vacations.unshift({
      id: Date.now().toString(),
      discordUser: interaction.user.username,
      discordId: interaction.user.id,
      duration: interaction.fields.getTextInputValue('duration').trim(),
      reason: interaction.fields.getTextInputValue('reason').trim(),
      gameId: interaction.fields.getTextInputValue('gameId').trim(),
      status: 'pending'
    });
    writeData(data);
    return interaction.reply({ content: '✅ تم إرسال طلب الإجازة بنجاح.', ephemeral: true });
  }
});

client.login(BOT_TOKEN);