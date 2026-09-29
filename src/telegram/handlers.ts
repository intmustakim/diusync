import { Bot, InlineKeyboard } from "grammy";
import { 
  getActiveDepartments, 
  getLiveVersionId, 
  getClassesForVersion, 
  getBatchesFromClasses,
  getSectionsForBatch,
  getRoutineForSection
} from "./api";
import { formatDeptName } from "@/lib/departments";
import { DAY_ORDER } from "@/lib/types";
import { formatTime } from "@/lib/normalize";

export function setupHandlers(bot: Bot) {
  
  // 1. /start command
  bot.command("start", async (ctx) => {
    try {
      const depts = await getActiveDepartments();
      const keyboard = new InlineKeyboard();
      
      depts.forEach((dept, index) => {
        keyboard.text(formatDeptName(dept), `dept_${dept.id}`);
        if (index % 2 !== 0) keyboard.row();
      });
      
      await ctx.reply(
        "👋 Welcome to the DIU Routine Bot!\n\nPlease select your Department to get started:",
        { reply_markup: keyboard }
      );
    } catch (e) {
      await ctx.reply("❌ Error loading departments. Please try again later.");
    }
  });

  // 2. Department Selection -> Show Batches
  bot.callbackQuery(/dept_(.+)/, async (ctx) => {
    const deptId = ctx.match[1];
    await ctx.answerCallbackQuery();
    
    try {
      const versionId = await getLiveVersionId(deptId);
      if (!versionId) {
        return ctx.editMessageText(`❌ No active routine found for this department.`);
      }

      const classes = await getClassesForVersion(versionId);
      const batches = getBatchesFromClasses(classes);

      if (batches.length === 0) {
        return ctx.editMessageText(`❌ No batches found in the active routine.`);
      }

      const keyboard = new InlineKeyboard();
      // Add batches in a grid (3 per row)
      batches.forEach((batch, idx) => {
        keyboard.text(`Batch ${batch}`, `batch_${deptId}_${batch}`);
        if ((idx + 1) % 3 === 0) keyboard.row();
      });
      keyboard.row().text("⬅️ Back to Departments", "back_start");

      await ctx.editMessageText(
        `📚 Department: ${deptId.toUpperCase()}\n\nPlease select your Batch:`,
        { reply_markup: keyboard }
      );
    } catch (e) {
      await ctx.reply("❌ Error loading batches.");
    }
  });

  // 3. Batch Selection -> Show Sections
  bot.callbackQuery(/batch_(.+)_(.+)/, async (ctx) => {
    const deptId = ctx.match[1];
    const batch = ctx.match[2];
    await ctx.answerCallbackQuery();

    try {
      const versionId = await getLiveVersionId(deptId);
      if (!versionId) return;
      const classes = await getClassesForVersion(versionId);
      const sections = getSectionsForBatch(classes, batch);

      const keyboard = new InlineKeyboard();
      sections.forEach((sec, idx) => {
        keyboard.text(sec, `sec_${deptId}_${batch}_${sec}`);
        if ((idx + 1) % 4 === 0) keyboard.row();
      });
      keyboard.row().text("⬅️ Back to Batches", `dept_${deptId}`);

      await ctx.editMessageText(
        `📚 Dept: ${deptId.toUpperCase()} | Batch: ${batch}\n\nSelect your Section:`,
        { reply_markup: keyboard }
      );
    } catch (e) {
      await ctx.reply("❌ Error loading sections.");
    }
  });

  // 4. Section Selection -> Show Routine
  bot.callbackQuery(/sec_(.+)_(.+)_(.+)/, async (ctx) => {
    const deptId = ctx.match[1];
    const batch = ctx.match[2];
    const section = ctx.match[3];
    await ctx.answerCallbackQuery();

    try {
      const versionId = await getLiveVersionId(deptId);
      if (!versionId) return;
      const allScheduled = await getClassesForVersion(versionId);
      const routine = getRoutineForSection(allScheduled, batch, section);

      if (routine.length === 0) {
        return ctx.editMessageText(`❌ No classes found for Section ${section}.`);
      }

      // Format routine text
      let text = `🗓 *Routine: ${deptId.toUpperCase()} - Batch ${batch} (${section})*\n\n`;

      DAY_ORDER.forEach(day => {
        const dayClasses = routine.filter(c => c.day === day)
          .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
          
        if (dayClasses.length > 0) {
          text += `*${day}*\n`;
          dayClasses.forEach(c => {
            const time = `${formatTime(c.startTime)} - ${formatTime(c.endTime)}`;
            const room = c.room || "TBA";
            const lab = c.labSection ? ` (Lab ${c.labSection})` : "";
            text += `🕒 \`${time}\` | 🚪 *${room}*\n`;
            text += `📘 ${c.courseCode}${lab} - ${c.teacherInitials || "TBA"}\n\n`;
          });
        }
      });

      const keyboard = new InlineKeyboard()
        .text("⬅️ Back to Sections", `batch_${deptId}_${batch}`)
        .row()
        .text("🔄 Start Over", "back_start");

      // Use Markdown formatting
      await ctx.editMessageText(text, { 
        parse_mode: "Markdown",
        reply_markup: keyboard 
      });
      
    } catch (e) {
      await ctx.reply("❌ Error generating routine.");
    }
  });

  // Back to start
  bot.callbackQuery("back_start", async (ctx) => {
    await ctx.answerCallbackQuery();
    const depts = await getActiveDepartments();
    const keyboard = new InlineKeyboard();
    
    depts.forEach((dept, index) => {
      keyboard.text(formatDeptName(dept), `dept_${dept.id}`);
      if (index % 2 !== 0) keyboard.row();
    });
    
    await ctx.editMessageText(
      "👋 Welcome back!\n\nPlease select your Department:",
      { reply_markup: keyboard }
    );
  });
}
