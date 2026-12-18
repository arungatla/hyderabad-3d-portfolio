import {
  EDUCATION,
  EXPERIENCE,
  HistoricLandmark,
  LANDMARKS,
  PROFILE,
  PROJECTS,
  ProjectItem,
  SectionId,
  SKILLS,
  ThemeMode,
} from '../data/portfolio';
import { HyderabadWorld } from '../scene/HyderabadWorld';

type RailEntry =
  | { kind: 'overview'; label: string }
  | { kind: 'aerial'; label: string }
  | { kind: 'landmark'; id: HistoricLandmark['id']; label: string };

const RAIL_ENTRIES: RailEntry[] = [
  { kind: 'overview', label: 'Overview' },
  { kind: 'landmark', id: 'charminar', label: 'Charminar' },
  { kind: 'landmark', id: 'secretariat', label: 'Secretariat' },
  { kind: 'landmark', id: 'buddha', label: 'Hussain Sagar' },
  { kind: 'landmark', id: 'golconda', label: 'Golconda' },
  { kind: 'landmark', id: 'cybertowers', label: 'HITEC City' },
  { kind: 'landmark', id: 'birlamandir', label: 'Birla Mandir' },
  { kind: 'landmark', id: 'rgia', label: 'Airport' },
  { kind: 'aerial', label: 'Map' },
];

export class PortfolioUI {
  private world: HyderabadWorld;
  private theme: ThemeMode = 'day';
  private activeRailIdx = 0;
  private activeLandmark: HistoricLandmark | null = null;
  private activeSection: SectionId | null = null;
  private activeSkillName = SKILLS[0].name;
  private activeSkillGroup = 'All';
  private uiHidden = false;

  private appEl = document.getElementById('app')!;
  private heroEl = document.getElementById('hero-overlay')!;
  private drawerEl = document.getElementById('editorial-drawer')!;
  private drawerBodyEl = document.getElementById('drawer-body')!;
  private railStopsEl = document.getElementById('rail-stops')!;
  private toastRootEl = document.getElementById('toast-root')!;
  private navButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.top-nav button'));

  constructor(world: HyderabadWorld) {
    this.world = world;
    this.renderHero();
    this.renderRail();
    this.bindEvents();
  }

  private renderHero(): void {
    this.heroEl.innerHTML = `
      <div class="hero-eyebrow">${PROFILE.location} · 17.385° N, 78.487° E</div>
      <h1 class="hero-name">Arun <em>Gatla</em></h1>
      <p class="hero-lead">${PROFILE.bio}</p>
      <div class="hero-metrics">
        ${PROFILE.stats.map((s) => `<div><strong>${s.value}</strong><span>${s.label}</span></div>`).join('')}
      </div>
      <div class="hero-actions">
        <button class="btn-solid" id="hero-explore" type="button">Explore Hyderabad</button>
        <button class="btn-ghost" id="hero-work" type="button">Selected Work</button>
      </div>
    `;

    document.getElementById('hero-explore')?.addEventListener('click', () => {
      const charminar = LANDMARKS.find((l) => l.id === 'charminar')!;
      this.selectLandmark(charminar);
    });
    document.getElementById('hero-work')?.addEventListener('click', () => {
      this.openSection('work');
    });
  }

  private renderRail(): void {
    this.railStopsEl.innerHTML = RAIL_ENTRIES.map(
      (entry, idx) =>
        `<button class="rail-btn ${idx === this.activeRailIdx ? 'active' : ''}" type="button" data-idx="${idx}">${entry.label}</button>`
    ).join('');

    this.railStopsEl.querySelectorAll<HTMLButtonElement>('.rail-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        this.goToRailIndex(idx);
      });
    });
  }

  private goToRailIndex(idx: number): void {
    const wrapped = (idx + RAIL_ENTRIES.length) % RAIL_ENTRIES.length;
    this.activeRailIdx = wrapped;
    const entry = RAIL_ENTRIES[wrapped];
    this.renderRail();

    if (entry.kind === 'overview') {
      this.goOverview();
    } else if (entry.kind === 'aerial') {
      this.goAerial();
    } else {
      const lm = LANDMARKS.find((l) => l.id === entry.id)!;
      this.selectLandmark(lm);
    }
  }

  public goOverview(): void {
    this.activeRailIdx = 0;
    this.activeLandmark = null;
    this.activeSection = null;
    this.closeDrawer();
    this.heroEl.classList.remove('is-hidden');
    this.updateTopNav();
    this.renderRail();
    this.world.flyToOverview();
  }

  public goAerial(): void {
    this.activeRailIdx = RAIL_ENTRIES.length - 1;
    this.activeLandmark = null;
    this.activeSection = null;
    this.closeDrawer();
    this.heroEl.classList.add('is-hidden');
    this.updateTopNav();
    this.renderRail();
    this.world.flyToAerial();
  }

  public openSection(section: SectionId): void {
    this.activeSection = section;
    this.heroEl.classList.add('is-hidden');

    const sectionLandmarkMap: Record<SectionId, HistoricLandmark['id']> = {
      about: 'charminar',
      experience: 'golconda',
      stack: 'buddha',
      work: 'falaknuma',
      contact: 'birlamandir',
    };

    const lm = LANDMARKS.find((l) => l.id === sectionLandmarkMap[section])!;
    this.activeLandmark = lm;
    this.syncRailToLandmark(lm.id);

    if (section === 'work') {
      this.world.flyToAerial();
    } else {
      this.world.flyToLandmark(lm.id);
    }

    this.updateTopNav();
    this.renderDrawerForSection(section, lm);
    this.openDrawer();
  }

  public selectLandmark(lm: HistoricLandmark): void {
    this.activeLandmark = lm;
    this.activeSection = lm.section;
    this.heroEl.classList.add('is-hidden');
    this.syncRailToLandmark(lm.id);
    this.world.flyToLandmark(lm.id);
    this.updateTopNav();

    if (lm.projectId) {
      const proj = PROJECTS.find((p) => p.id === lm.projectId)!;
      this.renderProjectDetail(proj, lm);
    } else {
      this.renderDrawerForSection(lm.section, lm);
    }
    this.openDrawer();
  }

  private syncRailToLandmark(id: HistoricLandmark['id']): void {
    const found = RAIL_ENTRIES.findIndex((e) => e.kind === 'landmark' && e.id === id);
    if (found >= 0) {
      this.activeRailIdx = found;
      this.renderRail();
    }
  }

  private updateTopNav(): void {
    this.navButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.section === this.activeSection);
    });
  }

  private openDrawer(): void {
    this.drawerEl.classList.remove('hidden');
    this.world.setDrawerOpen(true);
  }

  private closeDrawer(): void {
    this.drawerEl.classList.add('hidden');
    this.world.setDrawerOpen(false);
  }

  private heritageBlock(lm: HistoricLandmark): string {
    return `
      <div class="heritage-note">
        <small>${this.esc(lm.name)} · ${this.esc(lm.era)} · ${this.esc(lm.coordinates)}</small>
        <p>${this.esc(lm.story)}</p>
      </div>
    `;
  }

  private renderDrawerForSection(section: SectionId, lm: HistoricLandmark): void {
    switch (section) {
      case 'about':
        this.drawerBodyEl.innerHTML = `
          <div class="drawer-head">
            <div>
              <div class="drawer-kicker">About · ${this.esc(lm.area)}</div>
              <h2 class="drawer-title">Arun Gatla</h2>
            </div>
            <button class="drawer-close" id="btn-close-drawer" type="button" aria-label="Close">×</button>
          </div>
          ${this.heritageBlock(lm)}
          <p class="drawer-copy">${this.esc(PROFILE.bio)}</p>
          <p class="drawer-copy">Focused on backend &amp; RESTful API architecture, thoughtful UI engineering, and practical AI integration across enterprise systems.</p>
          <div class="divider"></div>
          <div>
            <div class="section-label">Historic Landmarks</div>
            <div class="chip-wrap">
              ${LANDMARKS.map(
                (l) => `<button class="chip ${l.id === lm.id ? 'active' : ''}" type="button" data-lm="${l.id}">${this.esc(l.shortName)}</button>`
              ).join('')}
            </div>
          </div>
          <div style="display:flex; gap:10px; margin-top:4px;">
            <button class="btn-solid" id="btn-drawer-work" type="button">View Projects</button>
            <a class="btn-ghost" href="${PROFILE.resumeUrl}" target="_blank" rel="noreferrer">Resume ↗</a>
          </div>
        `;
        this.drawerBodyEl.querySelectorAll<HTMLButtonElement>('[data-lm]').forEach((b) => {
          b.addEventListener('click', () => {
            const target = LANDMARKS.find((l) => l.id === b.dataset.lm);
            if (target) this.selectLandmark(target);
          });
        });
        document.getElementById('btn-drawer-work')?.addEventListener('click', () => this.openSection('work'));
        break;

      case 'experience':
        this.drawerBodyEl.innerHTML = `
          <div class="drawer-head">
            <div>
              <div class="drawer-kicker">Experience · ${this.esc(lm.shortName)}</div>
              <h2 class="drawer-title">Career &amp; Craft</h2>
            </div>
            <button class="drawer-close" id="btn-close-drawer" type="button" aria-label="Close">×</button>
          </div>
          ${this.heritageBlock(lm)}
          <div>
            ${EXPERIENCE.map(
              (exp) => `
                <div class="exp-item">
                  <div class="exp-top">
                    <strong>${this.esc(exp.company)}</strong>
                    <span>${this.esc(exp.duration)}</span>
                  </div>
                  <div class="exp-role">${this.esc(exp.role)} · ${this.esc(exp.period)}</div>
                  <ul class="exp-points">
                    ${exp.points.map((p) => `<li>${this.esc(p)}</li>`).join('')}
                  </ul>
                </div>
              `
            ).join('')}
          </div>
          <div class="heritage-note">
            <small>Education · ${this.esc(EDUCATION.period)}</small>
            <p><strong>${this.esc(EDUCATION.degree)}</strong><br/>${this.esc(EDUCATION.school)} · ${this.esc(EDUCATION.detail)}</p>
          </div>
        `;
        break;

      case 'stack': {
        const groups = ['All', 'Frontend', 'Backend', 'AI & Data', 'Cloud'];
        const list = SKILLS.filter((s) => this.activeSkillGroup === 'All' || s.group === this.activeSkillGroup);
        const current = SKILLS.find((s) => s.name === this.activeSkillName) ?? SKILLS[0];

        this.drawerBodyEl.innerHTML = `
          <div class="drawer-head">
            <div>
              <div class="drawer-kicker">Technologies · ${this.esc(lm.shortName)}</div>
              <h2 class="drawer-title">18+ Tools &amp; Stack</h2>
            </div>
            <button class="drawer-close" id="btn-close-drawer" type="button" aria-label="Close">×</button>
          </div>
          ${this.heritageBlock(lm)}
          <div class="chip-wrap">
            ${groups.map((g) => `<button class="chip ${g === this.activeSkillGroup ? 'active' : ''}" type="button" data-grp="${g}">${g}</button>`).join('')}
          </div>
          <div class="skill-focus">
            <span>${this.esc(current.group)}</span>
            <strong>${this.esc(current.name)}</strong>
            <p>${this.esc(current.note)}</p>
          </div>
          <div class="chip-wrap">
            ${list.map((s) => `<button class="chip ${s.name === current.name ? 'active' : ''}" type="button" data-sk="${this.esc(s.name)}">${this.esc(s.name)}</button>`).join('')}
          </div>
        `;

        this.drawerBodyEl.querySelectorAll<HTMLButtonElement>('[data-grp]').forEach((b) => {
          b.addEventListener('click', () => {
            this.activeSkillGroup = b.dataset.grp!;
            this.renderDrawerForSection('stack', lm);
          });
        });
        this.drawerBodyEl.querySelectorAll<HTMLButtonElement>('[data-sk]').forEach((b) => {
          b.addEventListener('click', () => {
            this.activeSkillName = b.dataset.sk!;
            this.renderDrawerForSection('stack', lm);
          });
        });
        break;
      }

      case 'work':
        this.drawerBodyEl.innerHTML = `
          <div class="drawer-head">
            <div>
              <div class="drawer-kicker">Selected Work · Historic Sites</div>
              <h2 class="drawer-title">Projects Tour</h2>
            </div>
            <button class="drawer-close" id="btn-close-drawer" type="button" aria-label="Close">×</button>
          </div>
          <p class="drawer-copy">Each project is anchored to a Hyderabad landmark. Select one to fly directly there.</p>
          <div class="work-list">
            ${PROJECTS.map((proj) => {
              const host = LANDMARKS.find((l) => l.id === proj.landmarkId)!;
              return `
                <button class="work-row" type="button" data-proj="${proj.id}">
                  <div class="work-row-left">
                    <span class="work-num">${proj.index}</span>
                    <div>
                      <strong>${this.esc(proj.title)}</strong>
                      <small>${this.esc(proj.subtitle)} · ${this.esc(host.shortName)}</small>
                    </div>
                  </div>
                  <span class="work-arrow">↗</span>
                </button>
              `;
            }).join('')}
          </div>
        `;
        this.drawerBodyEl.querySelectorAll<HTMLButtonElement>('[data-proj]').forEach((b) => {
          b.addEventListener('click', () => {
            const p = PROJECTS.find((item) => item.id === b.dataset.proj);
            if (!p) return;
            const host = LANDMARKS.find((l) => l.id === p.landmarkId)!;
            this.selectLandmark(host);
          });
        });
        break;

      case 'contact':
        this.drawerBodyEl.innerHTML = `
          <div class="drawer-head">
            <div>
              <div class="drawer-kicker">Contact · ${this.esc(lm.shortName)}</div>
              <h2 class="drawer-title">Let’s Connect</h2>
            </div>
            <button class="drawer-close" id="btn-close-drawer" type="button" aria-label="Close">×</button>
          </div>
          ${this.heritageBlock(lm)}
          <p class="drawer-copy">${PROFILE.availability}. Reach me at <strong>${PROFILE.email}</strong> or send a note below.</p>
          <form id="contact-form" style="display:flex; flex-direction:column; gap:10px;">
            <div class="field"><label for="c-name">Name</label><input id="c-name" type="text" required placeholder="Your name" /></div>
            <div class="field"><label for="c-email">Email</label><input id="c-email" type="email" required placeholder="you@company.com" /></div>
            <div class="field"><label for="c-msg">Message</label><textarea id="c-msg" required placeholder="Tell me about the project or role..."></textarea></div>
            <div style="display:flex; gap:10px; margin-top:4px;">
              <button class="btn-solid" type="submit">Send Note</button>
              <button class="btn-ghost" id="btn-copy-email" type="button">Copy Email</button>
            </div>
          </form>
          <div class="divider"></div>
          <div class="chip-wrap">
            ${PROFILE.socials.map((s) => `<a class="chip" href="${s.url}" target="_blank" rel="noreferrer" style="text-decoration:none;">${this.esc(s.label)} ↗</a>`).join('')}
          </div>
        `;
        document.getElementById('btn-copy-email')?.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(PROFILE.email);
            this.toast(`Copied ${PROFILE.email}`);
          } catch {
            this.toast(PROFILE.email);
          }
        });
        document.getElementById('contact-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const name = (document.getElementById('c-name') as HTMLInputElement).value.trim() || 'Guest';
          this.toast(`Message sent from ${name} · ${PROFILE.email}`);
          (e.currentTarget as HTMLFormElement).reset();
        });
        break;
    }

    document.getElementById('btn-close-drawer')?.addEventListener('click', () => this.closeDrawer());
  }

  private renderProjectDetail(proj: ProjectItem, lm: HistoricLandmark): void {
    const idx = PROJECTS.findIndex((p) => p.id === proj.id);
    const nextProj = PROJECTS[(idx + 1) % PROJECTS.length];

    this.drawerBodyEl.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="drawer-kicker">Project ${proj.index} · ${this.esc(lm.shortName)}</div>
          <h2 class="drawer-title">${this.esc(proj.title)}</h2>
        </div>
        <button class="drawer-close" id="btn-close-drawer" type="button" aria-label="Close">×</button>
      </div>
      ${this.heritageBlock(lm)}
      <div class="meta-strip">
        <div class="meta-cell"><small>Role</small><strong>${this.esc(proj.role)}</strong></div>
        <div class="meta-cell"><small>Type</small><strong>${this.esc(proj.category)}</strong></div>
        <div class="meta-cell"><small>Year</small><strong>${this.esc(proj.year)}</strong></div>
      </div>
      <p class="drawer-copy">${this.esc(proj.summary)}</p>
      <p class="drawer-copy">${this.esc(proj.architecture)}</p>
      <ul class="exp-points">
        ${proj.highlights.map((h) => `<li>${this.esc(h)}</li>`).join('')}
      </ul>
      <div class="chip-wrap">
        ${proj.stack.map((s) => `<span class="chip" style="cursor:default;">${this.esc(s)}</span>`).join('')}
      </div>
      <div class="divider"></div>
      <div style="display:flex; gap:8px; justify-content:space-between; align-items:center;">
        <div style="display:flex; gap:6px;">
          <a class="btn-solid" href="${proj.liveUrl}" target="_blank" rel="noreferrer">${proj.id === 'saanp-ka-das' ? 'Play ↗' : 'Live ↗'}</a>
          <a class="btn-ghost" href="${proj.repoUrl}" target="_blank" rel="noreferrer">GitHub</a>
        </div>
        <button class="btn-ghost" id="btn-next-proj" type="button">Next →</button>
      </div>
    `;

    document.getElementById('btn-close-drawer')?.addEventListener('click', () => this.closeDrawer());
    document.getElementById('btn-next-proj')?.addEventListener('click', () => {
      const nextLm = LANDMARKS.find((l) => l.id === nextProj.landmarkId)!;
      this.selectLandmark(nextLm);
    });
  }

  private toggleTheme(): void {
    this.theme = this.theme === 'day' ? 'night' : 'day';
    document.documentElement.setAttribute('data-theme', this.theme);
    this.world.applyTheme(this.theme);
    this.toast(this.theme === 'day' ? 'Golden Hour — Daylight' : 'Midnight Nizami — Night');
  }

  private bindEvents(): void {
    document.getElementById('btn-home')?.addEventListener('click', () => this.goOverview());
    document.getElementById('btn-theme')?.addEventListener('click', () => this.toggleTheme());
    document.getElementById('btn-ui-toggle')?.addEventListener('click', () => {
      this.uiHidden = !this.uiHidden;
      this.appEl.classList.toggle('ui-hidden', this.uiHidden);
    });

    this.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.openSection(btn.dataset.section as SectionId);
      });
    });

    document.getElementById('btn-prev-stop')?.addEventListener('click', () => {
      this.goToRailIndex(this.activeRailIdx - 1);
    });
    document.getElementById('btn-next-stop')?.addEventListener('click', () => {
      this.goToRailIndex(this.activeRailIdx + 1);
    });

    window.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement | null;
      if (t?.tagName === 'INPUT' || t?.tagName === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (!this.drawerEl.classList.contains('hidden')) this.closeDrawer();
        else this.goOverview();
      } else if (e.key.toLowerCase() === 'd') {
        this.toggleTheme();
      } else if (e.key.toLowerCase() === 'h') {
        this.uiHidden = !this.uiHidden;
        this.appEl.classList.toggle('ui-hidden', this.uiHidden);
      } else if (e.key === 'ArrowRight') {
        this.goToRailIndex(this.activeRailIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        this.goToRailIndex(this.activeRailIdx - 1);
      } else if (e.key === '0' || e.key.toLowerCase() === 'm') {
        this.goAerial();
      } else if (e.key >= '1' && e.key <= '8') {
        const idx = Number(e.key) - 1;
        if (idx < RAIL_ENTRIES.length) this.goToRailIndex(idx);
      }
    });
  }

  public toast(message: string): void {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.toastRootEl.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  private esc(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  public getActiveLandmark(): HistoricLandmark | null {
    return this.activeLandmark;
  }
}
