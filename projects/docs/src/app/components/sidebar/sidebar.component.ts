import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonDirective } from '../ui/button';
import type { SidebarSection } from './sidebar.types';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, ButtonDirective],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent {
  readonly sections = input.required<readonly SidebarSection[]>();
  /** 使用者啟用了任一連結（滑鼠點擊或鍵盤 Enter 皆會觸發），供外層收起行動版選單 */
  readonly navigate = output<void>();
}
