const { 
  Client, 
  GatewayIntentBits, 
  Partials, 
  EmbedBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ActionRowBuilder, 
  Events, 
  REST, 
  Routes, 
  SlashCommandBuilder 
} = require('discord.js');
require('dotenv').config();

// =============================
// BOT INIT
// =============================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
});

// =============================
// CONFIG
// =============================
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

// Editable variables
let SERVER_NAME = null;
let OAUTH2_URL = "https://discord.com/oauth2/authorize?client_id=1437853345829355681&response_type=code&redirect_uri=https%3A%2F%2Frover.ltd%2Fverify%3Fguild%3D1989722968660876&scope=connections";

// =============================
// SLASH COMMANDS
// =============================
const commands = [
  new SlashCommandBuilder().setName("verify").setDescription("Send the verification message in the server"),
  new SlashCommandBuilder().setName("sendverify").setDescription("Send verification DMs to ALL members"),
  new SlashCommandBuilder()
    .setName("seturl")
    .setDescription("Update the OAuth2 verification URL")
    .addStringOption(opt => opt.setName("url").setDescription("New OAuth2 URL").setRequired(true)),
  new SlashCommandBuilder()
    .setName("setservername")
    .setDescription("Update the server name used in messages")
    .addStringOption(opt => opt.setName("name").setDescription("New server name").setRequired(true)),
].map(cmd => cmd.toJSON());

const rest = new REST({ version: "10" }).setToken(TOKEN);

(async () => {
  try {
    console.log("Registering slash commands...");
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log("✅ Slash commands registered.");
  } catch (err) {
    console.error("❌ Error registering commands:", err);
  }
})();

// =============================
// READY
// =============================
client.once(Events.ClientReady, () => {
  console.log(`🤖 Logged in as ${client.user.tag}`);
});

// =============================
// SLASH COMMAND HANDLER
// =============================
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  // /verify — send server verification message
  if (interaction.commandName === "verify") {
    const embed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("🤖 Verification Required")
      .setDescription(
        `To gain access to **${SERVER_NAME || interaction.guild.name}**, you must complete human verification.\n\n` +
        `If the button does not appear, update Discord or use a browser.`
      );

    const startBtn = new ButtonBuilder()
      .setCustomId("start_verification")
      .setLabel("Start Verification")
      .setStyle(ButtonStyle.Primary);

    await interaction.reply({
      embeds: [embed],
      components: [new ActionRowBuilder().addComponents(startBtn)],
    });
  }

  // /sendverify — DM all members
  if (interaction.commandName === "sendverify") {
    await interaction.reply({ content: "📨 Sending verification DMs...", ephemeral: true });
    const members = await interaction.guild.members.fetch();

    for (const [id, member] of members) {
      if (member.user.bot) continue;
      try {
        const dmEmbed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("🤖 Verification Required")
          .setDescription(
            `Hello ${member.user.username}!\nTo access **${SERVER_NAME || interaction.guild.name}**, you must complete verification.`
          );

        const startBtn = new ButtonBuilder()
          .setCustomId("start_verification")
          .setLabel("Start Verification")
          .setStyle(ButtonStyle.Primary);

        await member.send({ embeds: [dmEmbed], components: [new ActionRowBuilder().addComponents(startBtn)] });
      } catch {
        console.log(`⚠️ Could not DM ${member.user.tag}`);
      }
    }
  }

  // /seturl command
  if (interaction.commandName === "seturl") {
    if (!interaction.member.permissions.has("Administrator") && interaction.user.id !== interaction.guild.ownerId) {
      return interaction.reply({ content: "❌ You don't have permission.", ephemeral: true });
    }
    const newUrl = interaction.options.getString("url");
    if (!newUrl.startsWith("http")) return interaction.reply({ content: "❌ Invalid URL.", ephemeral: true });
    OAUTH2_URL = newUrl;
    return interaction.reply({ content: `✅ OAuth2 URL updated to:\n${OAUTH2_URL}`, ephemeral: true });
  }

  // /setservername command
  if (interaction.commandName === "setservername") {
    if (!interaction.member.permissions.has("Administrator") && interaction.user.id !== interaction.guild.ownerId) {
      return interaction.reply({ content: "❌ You don't have permission.", ephemeral: true });
    }
    SERVER_NAME = interaction.options.getString("name");
    return interaction.reply({ content: `✅ Server name updated to: **${SERVER_NAME}**`, ephemeral: true });
  }
});

// =============================
// BUTTON INTERACTION (UNCHANGED)
// =============================
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId === "start_verification") {
    const embed = new EmbedBuilder()
      .setColor("Blue")
      .setTitle("🤖 Verify Yourself to Gain Access to the Server")
      .setDescription(`Please complete our captcha **[here](${OAUTH2_URL})** to prove you are a human.`);

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
});

// =============================
// AUTO DM ON JOIN
// =============================
client.on(Events.GuildMemberAdd, async member => {
  if (member.user.bot) return;

  try {
    const dmEmbed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("🤖 Verification Required")
      .setDescription(`Hello ${member.user.username}!\nTo join **${SERVER_NAME || member.guild.name}**, please complete verification.`);

    const startBtn = new ButtonBuilder()
      .setCustomId("start_verification")
      .setLabel("Start Verification")
      .setStyle(ButtonStyle.Primary);

    await member.send({ embeds: [dmEmbed], components: [new ActionRowBuilder().addComponents(startBtn)] });
  } catch {}
});

// =============================
// KEEP ALIVE (Railway)
// =============================
const express = require("express");
const app = express();
app.get("/", (req, res) => res.send("Bot is alive."));
app.listen(process.env.PORT || 3000, () => console.log("🌐 Keep-alive server running."));

// =============================
// LOGIN
// =============================
client.login(TOKEN);