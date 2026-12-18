import { DOCUMENT, NgClass, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy, ChangeDetectorRef,
  Component,
  ContentChild,
  ContentChildren,
  ElementRef,
  EventEmitter,
  HostBinding,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Output,
  QueryList,
  Renderer2,
  TemplateRef,
  ViewChild,
  forwardRef,
  inject,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  MatAutocomplete, MatAutocompleteSelectedEvent, MatAutocompleteTrigger,
} from '@angular/material/autocomplete';
import { MatOptgroup, MatOption } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatFormFieldAppearance, MatHint, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';

import { FsChipModule } from '@firestitch/chip';
import { FsClearModule } from '@firestitch/clear';
import { guid } from '@firestitch/common';

import { Observable, Subject, of, timer } from 'rxjs';
import { debounce, delay, filter, switchMap, take, takeUntil, tap } from 'rxjs/operators';

import { isEqual, random } from 'lodash-es';


import { FsAutocompleteChipsPrefixDirective } from '../../directives';
import { FsAutocompleteChipsSubtemplateDirective } from '../../directives/autocomplete-chips-subtemplate.directive';
import { FsAutocompleteChipsNoResultsDirective } from '../../directives/autocomplete-no-results.directive';
import { FsAutocompleteObjectDirective } from '../../directives/autocomplete-object.directive';
import { FsAutocompleteChipsSuffixDirective } from '../../directives/chips-suffix.directive';
import { FsAutocompleteChipSelectedSuffixDirective } from '../../directives/selected-chip-suffix.directive';
import { FsAutocompleteChipsStaticDirective } from '../../directives/static-template.directive';
import { FsAutocompleteChipsTextValidIndicatorDirective } from '../../directives/text-valid-indicator.directive';
import { getObjectValue } from '../../helpers/get-object-value';
import { IAutocompleteItem } from '../../interfaces/autocomplete-item.interface';
import { DataType } from '../../interfaces/data-type';
import { ConfirmComponent } from '../confirm';


const defaultBackground = '#ebebeb';


@Component({
  selector: 'fs-autocomplete-chips',
  templateUrl: './autocomplete-chips.component.html',
  styleUrls: ['./autocomplete-chips.component.scss'],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => FsAutocompleteChipsComponent),
    multi: true,
  }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    MatFormField,
    NgClass,
    MatLabel,
    MatPrefix,
    MatIcon,
    NgTemplateOutlet,
    MatInput,
    MatAutocompleteTrigger,
    FormsModule,
    MatSuffix,
    MatAutocomplete,
    MatOption,
    MatOptgroup,
    FsClearModule,
    MatHint,
    FsChipModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
  ],
})
export class FsAutocompleteChipsComponent
implements OnInit, OnDestroy, ControlValueAccessor {

  @ViewChild(MatInput, { read: ElementRef })
  public matInputEl: ElementRef;

  @ViewChild(MatAutocomplete)
  public autocomplete: MatAutocomplete;

  @ViewChild(MatAutocompleteTrigger)
  public autocompleteTrigger: MatAutocompleteTrigger;

  @ViewChild(MatFormField, { read: ElementRef })
  public formField: ElementRef = null;

  @ContentChild(FsAutocompleteObjectDirective, { read: TemplateRef })
  public objectTemplate: TemplateRef<FsAutocompleteObjectDirective> = null;

  @ContentChildren(FsAutocompleteChipSelectedSuffixDirective)
  public chipSelectedSuffixes: QueryList<FsAutocompleteChipSelectedSuffixDirective>;

  @ContentChild(FsAutocompleteChipsSuffixDirective, { read: TemplateRef })
  public chipsSuffixTemplate: TemplateRef<FsAutocompleteChipsSuffixDirective>;

  @ContentChild(FsAutocompleteChipsPrefixDirective, { static: true })
  public chipsPrefix: FsAutocompleteChipsPrefixDirective;

  @ContentChild(FsAutocompleteChipsTextValidIndicatorDirective, { read: TemplateRef })
  public textValidIndicatorTemplate: TemplateRef<FsAutocompleteChipsTextValidIndicatorDirective>;

  @ContentChild(FsAutocompleteChipsNoResultsDirective, { read: TemplateRef, static: true })
  public noResultsTemplate: TemplateRef<FsAutocompleteChipsNoResultsDirective>;

  @ContentChildren(FsAutocompleteChipsStaticDirective)
  public staticDirectives: QueryList<FsAutocompleteChipsStaticDirective>;

  @ContentChild(FsAutocompleteChipsSubtemplateDirective, { read: TemplateRef })
  public objectSubtemplate: TemplateRef<FsAutocompleteChipsSubtemplateDirective> = null;

  @Input() public fetch: (keyword: string) => Observable<unknown>;
  @Input() public appearance: MatFormFieldAppearance;
  @Input() public floatLabel: 'always' | 'auto';
  @Input() public readonly = false;
  @Input() public size: 'large' | 'small' | 'medium' = 'medium';
  @Input() public label: string;
  @Input() public placeholder: string;
  @Input() public chipImage = 'image';
  @Input() public chipBackground: string;
  @Input() public chipColor: string;
  @Input() public chipIcon: string;
  @Input() public chipIconColor: string;
  @Input() public chipClass: string;
  @Input() public chipPadding: string;
  @Input() public shape: 'roundChip' | 'squareChip' | 'none' = 'roundChip';
  @Input() public hint: string;
  @Input() public allowText: boolean;
  @Input() public allowObject = true;
  @Input() public delay = 200;
  @Input() public minPanelWidth = 200;
  @Input() public maxPanelHeight: string | number = 400;
  @Input() public validateText: (text: string) => boolean;
  @Input() public removable = true;
  @Input() public allowClear = true;
  @Input() public color = '';
  @Input() public background = defaultBackground;
  @Input() public orderable = false;
  @Input() public padless = false;
  @Input() public initOnClick = false;
  @Input() public fetchOnFocus = true;
  @Input() public multiple = true;
  @Input() public multipleAdd = true;
  @Input() public confirm = false;
  @Input() public disabled = false;
  @Input() public groupBy: (item: any) => string;
  @Input() public panelWidth: string | number;
  @Input() public panelPosition: 'auto' | 'above' | 'below' = 'auto';
  @Input() public set panelClass(value) {
    this.panelClasses = [
      ...['fs-autocomplete-chips-panel', 'fs-autocomplete-chips-panel-'.concat(this.guid)],
      value,
    ];
  }

  @Input()
  public compareWith: (o1: any, o2: any) => boolean;

  @Output() public selected = new EventEmitter<{ data: any, panelClosed: boolean }>();
  @Output() public removed = new EventEmitter();
  @Output() public reordered = new EventEmitter();
  @Output('clear') public clearEvent = new EventEmitter();
  @Output() public panelOpened = new EventEmitter<void>();
  @Output() public panelClosed = new EventEmitter<void>();

  @HostBinding('class.fs-form-wrapper')
  public formWrapper = true;

  public data: IAutocompleteItem[];
  public textData: Partial<IAutocompleteItem> = {};
  public dataType = DataType;
  public keyword: string = null;
  public noResults = false;
  public name = 'autocomplete_'.concat(random(1, 9999999));
  public _model: any[] = [];
  public inited = false;
  public groupData: { label: string, data: IAutocompleteItem[] }[] = [];
  public panelClasses: string[];
  public guid = guid();

  private _keyword$ = new Subject<InputEvent>();
  private _fetch$ = new Subject<string>();
  private _destroy$ = new Subject();
  private _el = inject(ElementRef);
  private _styleElement: HTMLStyleElement;
  private _renderer = inject(Renderer2);
  private _document = inject(DOCUMENT);  
  private _cdRef = inject(ChangeDetectorRef);
  private _dialog = inject(MatDialog);

  public get model() {
    return this._model;
  }

  public get hasValue() {
    return !!(this.model || []).length;
  }

  public get panelOpen(): boolean {
    return this.autocomplete.isOpen;
  }

  /** True once a chip background is supplied, either as a path or as a literal. */
  public get hasChipBackground(): boolean {
    return !!this.chipBackground || this.background !== defaultBackground;
  }

  /** Maps this component's shape names onto fs-chip's. */
  public get chipShape(): 'round' | 'square' | 'none' {
    // A single select holds one value rather than a collection, so it reads as a
    // value and not as a chip. Supplying a background says the chip is meant to be
    // seen, so that opts back out.
    if (!this.multiple && !this.hasChipBackground) {
      return 'none';
    }

    switch (this.shape) {
      case 'squareChip':
        return 'square';

      case 'none':
        return 'none';

      default:
        return 'round';
    }
  }

  // Only while empty: once there are chips a placeholder would sit beside them as
  // if it were another value. What is given is always shown — for a field with no
  // label the placeholder is the only thing naming it. Nothing is invented when
  // none is given, though: a "None" in that space reads as a value the field
  // holds rather than as the absence of one.
  public get placeholderText(): string {
    return this.model.length === 0 ?
      (this.placeholder ?? '') :
      '';
  }

  public get inputEl(): HTMLInputElement {
    return this.matInputEl?.nativeElement;
  }

  private _onTouched: () => void;
  private _onChange: (value: any) => void;
  private _focused = false;

  public registerOnChange(fn: (value: any) => any): void {
    this._onChange = fn;
  }

  public registerOnTouched(fn: () => any): void {
    this._onTouched = fn;
  }

  @HostListener('dragstart', ['$event'])
  public dragStart(e) {
    e.preventDefault();
  }

  public setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this._cdRef.markForCheck();
  }

  public ngOnInit(): void {
    this.compareWith = this.compareWith || ((o1: any, o2: any) =>  {
      return isEqual(o1, o2) || 
        (o1?.id && o2?.id && o1?.id === o2?.id ) || 
        (o1?.guid && o2?.guid && o1?.guid === o2?.guid);
    });
    this.inited = !this.initOnClick;
    this.panelClass = '';

    this._listenFetch();
    this._listenKeywordChange();
    this._initPanelHeight();
  }

  public drop(event: CdkDragDrop<unknown>): void {
    const { previousIndex, currentIndex } = event;

    if (previousIndex === currentIndex) {
      return;
    }

    moveItemInArray(this._model, previousIndex, currentIndex);

    this.reordered.emit({
      item: this._model[currentIndex],
      from: previousIndex,
      to: currentIndex,
      items: this._model,
    });

    this._updateModel(this._model);
  }

  public selectAll(): void {
    this.data?.forEach((selected) => {
      if (selected.type === DataType.Object) {
        this._addObject(selected);
      }

      if (selected.type === DataType.Text) {
        this._addText(selected.data);
      }
    });
  }

  public inputed(event): void {
    if (this.readonly || this.disabled) {
      return;
    }

    this._keyword$.next(event);
  }

  public keyDown(event: KeyboardEvent): void {
    if (this.readonly || this.disabled || ['ArrowDown', 'ArrowUp'].indexOf(event.code) !== -1) {
      return;
    }
    
    if(
      (event.code === 'Backspace' || event.code === 'Delete') &&
      this.removable &&
      !this.keywordLength
    ) {
      if (this.multiple) {
        this.model.pop();
        this._updateModel(this.model);
      } else {
        this._updateModel([]);
      }
    } else if (event.code === 'Enter') {
      if(!this.allowText) {
        this.unfocus();
      }
    } else if (event.code === 'Tab') {
      const activeOption = this.autocompleteTrigger.activeOption;

      // Tab completes typed text with the highlighted option. With nothing typed it only moves
      // on: the first suggestion is highlighted on its own, so tabbing through must not add it.
      if (activeOption && this._getKeyword()) {
        this._select(activeOption.value);
      }
    }
  }

  public chipFocus(event: FocusEvent): void {
    event.stopImmediatePropagation();
    event.stopPropagation();
    event.preventDefault();
  }

  public chipRemovedMousedown(event: UIEvent): void {
    // Used to bypass focus event
    event.preventDefault();
  }

  public chipRemoved(item): void {
    this._model = this.model
      .filter((modelItem) => modelItem !== item);

    this._updateModel(this._model);
    this.removed.emit(item);

    if (this.autocomplete.isOpen) {
      if (!this._focused) {
        this.focus();
      } else {
        this._fetch$.next(this.keyword);
      }
    } else {
      this.unfocus();
    }
  }

  public focus(): void {
    if (!this.disabled) {
      this.inited = true;
      this._cdRef.markForCheck();
      this.inputEl.focus();
    }    
  }

  public unfocus() {
    if((document as any).activeElement?.blur) {  
      (document as any).activeElement.blur();
    }
  }

  public clearClick(): void {
    this.clear(true);
    this.clearEvent.emit();
  }

  public clear(closePanel = true): void {
    if (closePanel) {
      this.closePanel();
    }

    this._clearInput();
    this._clearData();
    this.noResults = false;
    this._updateModel([]);
  }

  public closePanel(): void {
    this.autocompleteTrigger?.closePanel();
  }

  public openPanel(): void {
    this.autocompleteTrigger?.openPanel();
  }

  public closed(): void {
    this.panelClosed.emit();
    if(this.initOnClick) {
      
      this.inited = false;
    }
  }

  public opened(): void {
    this.panelOpened.emit();
    this._updateStaticDirectives();

    // Rezize panel to input width and do it a few times because of Mat dialog auto resize
    timer(0, 100)
      .pipe(  
        take(3),
        takeUntil(this._destroy$),
      )
      .subscribe(() => {
        const panel = document.getElementById(this.autocomplete.id)?.parentElement;
        if(panel) {
          const width = this._el.nativeElement.offsetWidth < this.minPanelWidth ? 
            this.minPanelWidth : 
            this._el.nativeElement.offsetWidth;
          panel.style.width = `${width}px`;
        }
      });
  }

  public blured(): void {
    const keyword = this._getKeyword();

    // Text the box takes is kept as a chip when the focus moves on, as Enter or a comma keeps
    // it, never thrown away. It is added at once rather than after the delay below, so that a
    // press on the form's submit button saves it. A pick from the list never blurs the box
    // first (optionMousedown), so the typed text cannot be added in place of the pick.
    if (this.allowText && this.validText(keyword)) {
      this._select({
        type: DataType.Text,
        data: keyword,
      }, false);
    }

    // Read before the text is cleared, so that confirm can ask about the text left over
    const unconfirmed = this.confirm && !!this._getKeyword();

    of(true)
      .pipe(
        delay(100),
        tap(() => {
          this._focused = false;

          if (!unconfirmed) {
            this.keyword = '';
          }

          this._cdRef.detectChanges();
        }),
        filter(() => unconfirmed),
        switchMap(() => this._dialog.open(ConfirmComponent, {
          disableClose: true,
        })
          .afterClosed(),
        ),
        take(1),
        takeUntil(this._destroy$),
      )
      .subscribe((result) => {
        this._focused = true;
        switch (result) {
          case 'review':
            this.inputEl.focus();

            break;

          case 'discard':
            this._clearInput();
            break;
        }
      });
  }

  public focused(): void {
    this.inited = true;
    this._focused = true;
    this._cdRef.markForCheck();

    if (this.fetchOnFocus) {
      this._fetch$.next(this.keyword);
      this.autocompleteTrigger.openPanel();
    }
  }

  public get isFocused(): boolean {
    return this._focused;
  }

  public get isOpen(): boolean {
    return this.autocomplete?.isOpen || false;
  }

  // In multi-select add mode, selecting an option adds it and keeps the panel open
  private get _closePanelOnSelect(): boolean {
    return !(this.multiple && this.multipleAdd);
  }

  public optionTextClick(event: UIEvent, value: any): void {
    this.optionClick(event, value, this._closePanelOnSelect);
    this._clearData();
  }

  public optionObjectClick(event: UIEvent, value: any): void {
    this.optionClick(event, value, this._closePanelOnSelect);
  }

  public optionClick(event: UIEvent, value: any, closePanel = true): void {
    event.stopImmediatePropagation();
    event.stopPropagation();
    event.preventDefault();

    this._select(value, closePanel);

    // The box loses the focus once the pick is made, as it did when the press blurred it
    this.inputEl?.blur();
  }

  // A press on the list keeps the focus in the box until its click picks the option. Blurring
  // on the press would add or clear the typed text first, and clearing it took the typed
  // text's own option out of the list, so a press longer than a moment picked nothing.
  public optionMousedown(event: MouseEvent): void {
    event.preventDefault();
  }

  public optionSelected(event: MatAutocompleteSelectedEvent): void {
    if (!event.option.value) {
      return;
    }

    this._select(event.option.value, this._closePanelOnSelect);
  }

  public writeValue(value: any): void {
    if (value) {
      value = Array.isArray(value) ? value : [value];

      value = value.map((item) => {
        return typeof item === 'object' ?
          this._createObjectItem(item) :
          this._createTextItem(item, true);
      });

    } else {
      value = [];
    }

    this._model = value;
    this._cdRef.markForCheck();
  }

  public staticClick(event: MouseEvent, index): void {
    event.stopPropagation();
    event.preventDefault();

    const staticDirective: FsAutocompleteChipsStaticDirective = this.staticDirectives.toArray()[index];
    staticDirective.click.emit(event);
    staticDirective.selected.emit(this.keyword);

    // The static option has taken the typed text, so the blur does not add it as a chip too
    this._clearInput();

    if (this.inputEl) {
      this.inputEl.blur();
    }
  }

  public ngOnDestroy(): void {
    this._destroy$.next(null);
    this._destroy$.complete();

    if(this._styleElement) {
      this._renderer.removeChild(this._document.head, this._styleElement);
      this._styleElement = null;
    }
  }

  public validText(text: string | null): boolean {
    // The keyword is null until something is typed. Empty text is never valid, so the
    // host's validateText is only ever asked about real text, never about null.
    const value = typeof text === 'string' ? text : '';

    return value.trim().length > 0 && (!this.validateText || this.validateText(value));
  }
  
  public get keywordLength(): number {
    return typeof this.keyword === 'string' ? this.keyword.length : 0; 
  }

  private _clearData(): void {
    this.data = null;
    this.groupData = [];
  }

  private _clearInput(): void {
    if (this.inputEl) {
      this.inputEl.value = '';
    }

    this.textData = {};
    this.keyword = '';
    this._cdRef.markForCheck();
  }

  private _select(selected, closePanel = true): void {
    if (this.data) {
      const index = this.data.indexOf(selected);

      if (index !== -1) {
        this.data.splice(index, 1);
      }

      if(this.groupBy) {
        this._groupBy();
      }
    }

    const value = this.allowObject && this.allowText ? selected : selected.data;
    if (!this._model.includes(value)) {
      switch (selected.type) {
        case DataType.Object:
          this._addObject(selected);
          this.selected.emit({ data: selected, panelClosed: closePanel });
          break;

        case DataType.Text:
          this._addText(selected.data);
          this.selected.emit({ data: selected.data, panelClosed: closePanel });
          break;
      }
    }

    if (closePanel) {
      this._clearInput();
      this._close();
      this.closePanel();
    } else {
      this._clearInput();
      setTimeout(() => {
        if (this.autocompleteTrigger) {
          this.autocompleteTrigger.updatePosition();
        }
      });
    }
  }

  private _createTextItem(data, valid: boolean): IAutocompleteItem {
    return {
      data,
      type: DataType.Text,
      valid,
    };
  }

  private _createObjectItem(data): IAutocompleteItem {
    return {
      data,
      type: DataType.Object,
      image: getObjectValue(data, this.chipImage),
      icon: getObjectValue(data, this.chipIcon),
      iconColor: getObjectValue(data, this.chipIconColor) || this.chipIconColor,
      class: getObjectValue(data, this.chipClass) || this.chipClass,
      background: getObjectValue(data, this.chipBackground) || this.chipBackground,
      color: getObjectValue(data, this.chipColor) || this.chipColor,
    };
  }

  private _updateModel(value): void {
    this._model = value;

    const model = this._model.map((item) => {
      if (!this.allowText || !this.allowObject) {
        return item.data;
      }

      return item;
    });

    this._onChange(this.multiple ? model : model[0] || null);
    this._onTouched();
  }

  private _addObject(object): void {
    if(!this.multiple) {
      this._updateModel([object]);
    } else {
      this._updateModel([...this._model, object]);
    }
  }

  private _addText(text): void {
    if (this.validText(text)) {
      const textObject = this._createTextItem(text, true);

      // A single box holds one value, so typed text replaces it as a picked object does
      if (!this.multiple) {
        this._updateModel([textObject]);
      } else {
        this._updateModel([...this._model, textObject]);
      }
    }
  }

  private _close(): void {
    this._clearInput();
  }

  private _getKeyword() {
    return this.inputEl?.value.trim() || '';
  }

  private _updateStaticDirectives() {
    this.staticDirectives.forEach((staticDirective) => {
      staticDirective.isShow = staticDirective.show(this._getKeyword());
      staticDirective.isDisabled = staticDirective.disable(this._getKeyword());
    });
  }

  private _initPanelHeight(): void {
    if(this.maxPanelHeight) {
      this._styleElement = this._document.createElement('style');
      const maxPanelHeight = String(this.maxPanelHeight).match(/^\d+$/) ? `${this.maxPanelHeight}px` : this.maxPanelHeight;
    
      const css = `.fs-autocomplete-chips-panel-${this.guid} { max-height:  min(50vh, ${maxPanelHeight}) !important; }`;
      this._renderer.appendChild(this._styleElement, this._renderer.createText(css));
      this._renderer.appendChild(this._document.head, this._styleElement);
    }
  }

  private _listenKeywordChange(): void {
    this._keyword$
      .pipe(
        tap(() => {
          this._updateStaticDirectives();
          this._cdRef.markForCheck();
        }),
        tap(() => {
          setTimeout(() => {
            this.autocomplete.panel?.nativeElement.classList.add('fetching');
          });
        }),
        tap((e) => {
          let keyword = this._getKeyword();

          if (this.allowText) {
            // A comma ends an entry: the text around it becomes chips, never the comma itself
            if (e.data === ',') {
              keyword
                .split(',')
                .map((text) => text.trim())
                .filter((text) => !!text)
                .forEach((text) => {
                  this._select({
                    type: DataType.Text,
                    data: text,
                  });
                });

              this._clearInput();
              keyword = '';
            }
          }

          this.keyword = keyword;
        }),
        debounce(() => {
          let timerDelay = 0;
          if (this.keyword.length && this.allowObject) {
            timerDelay = this.delay;
          }

          return timer(timerDelay);
        }),
        takeUntil(this._destroy$),
      )
      .subscribe(() => {
        this._fetch$.next(this.keyword);
      });
  } 

  private _listenFetch(): void {
    this._fetch$
      .pipe(
        switchMap((keyword) => {
          this.autocompleteTrigger.openPanel();
          this._cdRef.markForCheck();

          if (this.allowText) {
            this.textData = this._createTextItem(keyword, this.validText(keyword));
          }

          if (this.allowObject) {
            this.noResults = false;

            return this._doFetchByKeyword(keyword);
          }

          return of([]);
        }),
        tap(() => this.autocomplete.panel?.nativeElement.classList.remove('fetching')),
        takeUntil(this._destroy$),
      )
      .subscribe(() => {
        this._cdRef.markForCheck();
      });
  }

  private _doFetchByKeyword(keyword: string): Observable<unknown> {
    return this.fetch(keyword || '')
      .pipe(
        tap((response: unknown) => {
          if (!Array.isArray(response)) {
            return;
          }

          this.data = response
            .map((data) => {
              return this._createObjectItem(data);
            })
            .filter((item) => {
              return !this.model.some((model) => {
                return this.compareWith(model.data, item.data);
              });
            });

          if(this.groupBy) {
            this._groupBy();
          }

          this.noResults = !this.data.length;
        }),
      );
  }

  private _groupBy() {
    this.groupData = Object.values(this.data
      .reduce((acc, item) => {
        const label = this.groupBy(item.data);
        acc[label] = {
          label,
          data: [
            ...(acc[label]?.data || []),
            item,
          ],
        };

        return acc;
      }, []));
  }

}
