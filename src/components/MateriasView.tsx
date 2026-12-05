import React, {useMemo, useRef, useState} from 'react';
import {StudyStatus, Subject, SubjectColor, TopicDifficulty} from '../types/study';
import {getSubjectColorStyle, SUBJECT_COLOR_OPTIONS} from '../utils/gamification';
import {parseCsvSubjects, statusLabelPt} from '../utils/storage';

interface MateriasViewProps {
  subjects: Subject[];
  initialFormOpen?: boolean;
  onAddSubject: (name: string, firstTopic: string, color: SubjectColor) => void;
  onUpdateSubject: (subjectId: string, name: string, color: SubjectColor) => void;
  onAddTopic: (subjectId: string, topicName: string, difficulty?: TopicDifficulty) => void;
  onCycleTopicStatus: (subjectId: string, topicId: string) => void;
  onDeleteTopic: (subjectId: string, topicId: string) => void;
  onDeleteSubject: (subjectId: string) => void;
  onImportSubjects: (imported: Subject[]) => void;
  onScheduleTopicToday: (subjectId: string, subjectName: string, topicName: string) => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_CSV = `Matéria;Conteúdo;Status
Química Orgânica;Cadeias carbônicas;Preciso concluir
Química Orgânica;Funções oxigenadas;Ver mais tarde
Biologia;Genética Mendeliana;Concluído`;

type SubjectFilter = 'all' | 'in_progress' | 'completed';

export const MateriasView: React.FC<MateriasViewProps> = ({
  subjects,
  initialFormOpen = false,
  onAddSubject,
  onUpdateSubject,
  onAddTopic,
  onCycleTopicStatus,
  onDeleteTopic,
  onDeleteSubject,
  onImportSubjects,
  onScheduleTopicToday,
  onNotify,
}) => {
  const [formOpen, setFormOpen] = useState(initialFormOpen);
  const [subjectName, setSubjectName] = useState('');
  const [topicName, setTopicName] = useState('');
  const [subjectColor, setSubjectColor] = useState<SubjectColor>('blue');

  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editSubjectColor, setEditSubjectColor] = useState<SubjectColor>('blue');

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<SubjectFilter>('all');

  const [addingTopicFor, setAddingTopicFor] = useState<string | null>(null);
  const [newTopicText, setNewTopicText] = useState('');
  const [newTopicDifficulty, setNewTopicDifficulty] = useState<TopicDifficulty>('medio');

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [csvDraft, setCsvDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const globalStats = useMemo(() => {
    const totalTopics = subjects.reduce((acc, s) => acc + s.topics.length, 0);
    const doneTopics = subjects.reduce(
      (acc, s) => acc + s.topics.filter((t) => t.status === 'done').length,
      0
    );
    const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;
    return {totalTopics, doneTopics, pct};
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subjects.filter((s) => {
      const done = s.topics.filter((t) => t.status === 'done').length;
      const isComplete = s.topics.length > 0 && done === s.topics.length;

      if (filterMode === 'completed' && !isComplete) return false;
      if (filterMode === 'in_progress' && isComplete) return false;

      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.topics.some((t) => t.name.toLowerCase().includes(q))
      );
    });
  }, [subjects, searchQuery, filterMode]);

  const handleSubmitSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim() || !topicName.trim()) return;
    onAddSubject(subjectName.trim(), topicName.trim(), subjectColor);
    setSubjectName('');
    setTopicName('');
    setSubjectColor('blue');
    setFormOpen(false);
    onNotify(`Matéria "${subjectName.trim()}" adicionada.`);
  };

  const handleSaveSubjectEdit = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    if (!editSubjectName.trim()) return;
    onUpdateSubject(subjectId, editSubjectName.trim(), editSubjectColor);
    setEditingSubjectId(null);
    onNotify('Matéria atualizada.');
  };

  const handleAddTopicSubmit = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    if (!newTopicText.trim()) return;
    onAddTopic(subjectId, newTopicText.trim(), newTopicDifficulty);
    setNewTopicText('');
    setNewTopicDifficulty('medio');
    setAddingTopicFor(null);
    onNotify('Novo conteúdo adicionado.');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setCsvDraft(text);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmImport = () => {
    const parsed = parseCsvSubjects(csvDraft);
    if (parsed.length === 0) {
      onNotify('Nenhuma matéria válida encontrada no CSV.');
      return;
    }
    onImportSubjects(parsed);
    setCsvDraft('');
    setImportModalOpen(false);
    onNotify(`${parsed.length} matéria(s) importada(s) com sucesso.`);
  };

  const handleDownloadSample = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_CSV], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modelo-cronograma.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Título e Ações */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display-lg-mobile md:text-3xl text-light-on-surface">Matérias</h1>
            <p className="font-body-sm text-light-on-surface-variant">
              {globalStats.doneTopics} de {globalStats.totalTopics} conteúdos concluídos ({globalStats.pct}% do edital)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-light-primary text-light-on-primary font-label-md hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {formOpen ? 'close' : 'add'}
            </span>
            <span>{formOpen ? 'Cancelar' : 'Adicionar matéria'}</span>
          </button>
        </div>

        {/* Barra de busca e filtros */}
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar matéria ou conteúdo..."
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-lowest pl-9 pr-3 py-2 font-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                {id: 'all', label: 'Todas'},
                {id: 'in_progress', label: 'Em andamento'},
                {id: 'completed', label: 'Concluídas'},
              ] as {id: SubjectFilter; label: string}[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilterMode(item.id)}
                className={`px-3 py-1.5 rounded-full font-label-sm transition-colors cursor-pointer ${
                  filterMode === item.id
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Formulário rápido de nova matéria */}
        {formOpen && (
          <form
            onSubmit={handleSubmitSubject}
            className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title-md text-light-on-surface">Nova matéria e conteúdo</h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Fechar formulário"
                className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="subject-name" className="font-label-md text-light-on-surface">
                  Nome da matéria
                </label>
                <input
                  id="subject-name"
                  type="text"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="Ex: Química Orgânica"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="topic-name" className="font-label-md text-light-on-surface">
                  Primeiro conteúdo
                </label>
                <input
                  id="topic-name"
                  type="text"
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                  placeholder="Ex: Cadeias carbônicas e funções"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-label-sm text-light-on-surface-variant">Cor da matéria:</span>
                <div className="flex items-center gap-1.5">
                  {SUBJECT_COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSubjectColor(opt.id)}
                      title={opt.label}
                      aria-label={`Cor ${opt.label}`}
                      className={`w-6 h-6 rounded-full ${opt.dot} cursor-pointer transition-transform ${
                        subjectColor === opt.id
                          ? 'ring-2 ring-offset-2 ring-light-primary scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full md:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                Salvar matéria
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Lista de Matérias e Conteúdos */}
      {filteredSubjects.length === 0 ? (
        <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-8 text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[30px] text-light-on-surface-variant">
            menu_book
          </span>
          <p className="font-title-md text-light-on-surface">Nenhuma matéria encontrada</p>
          <p className="font-body-sm text-light-on-surface-variant">
            Tente limpar a busca ou adicione uma nova matéria para começar.
          </p>
        </div>
      ) : (
        <section aria-label="Lista de matérias" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSubjects.map((subject) => {
            const total = subject.topics.length;
            const done = subject.topics.filter((t) => t.status === 'done').length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const isComplete = total > 0 && done === total;
            const colorStyle = getSubjectColorStyle(subject.color);
            const isEditing = editingSubjectId === subject.id;

            return (
              <article
                key={subject.id}
                className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3"
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSaveSubjectEdit(e, subject.id)}
                    className="flex flex-col gap-2.5 pb-2 border-b border-light-outline-variant"
                  >
                    <input
                      type="text"
                      value={editSubjectName}
                      onChange={(e) => setEditSubjectName(e.target.value)}
                      className="rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-title-md text-light-on-surface"
                      required
                    />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {SUBJECT_COLOR_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setEditSubjectColor(opt.id)}
                            className={`w-5 h-5 rounded-full ${opt.dot} cursor-pointer ${
                              editSubjectColor === opt.id
                                ? 'ring-2 ring-offset-1 ring-light-primary'
                                : 'opacity-65'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSubjectId(null)}
                          className="px-2.5 py-1 rounded-md font-label-sm text-light-on-surface-variant cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 rounded-md bg-light-primary text-light-on-primary font-label-sm cursor-pointer"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <header className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${colorStyle.dot}`} />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="font-title-lg text-light-on-surface truncate">
                            {subject.name}
                          </h2>
                          {isComplete && (
                            <span
                              title="Matéria 100% concluída!"
                              className="material-symbols-outlined text-[18px] text-success"
                            >
                              workspace_premium
                            </span>
                          )}
                        </div>
                        <p className="font-body-sm text-light-on-surface-variant">
                          {done} de {total}{' '}
                          {total === 1 ? 'conteúdo concluído' : 'conteúdos concluídos'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`font-mono-sm tabular-nums mr-1 ${
                          isComplete
                            ? 'text-success font-semibold'
                            : 'text-light-primary font-semibold'
                        }`}
                      >
                        {pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubjectId(subject.id);
                          setEditSubjectName(subject.name);
                          setEditSubjectColor(subject.color ?? 'blue');
                        }}
                        aria-label={`Editar matéria ${subject.name}`}
                        className="p-1 text-light-on-surface-variant/70 hover:text-light-primary cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      {subjects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSubject(subject.id);
                            onNotify(`Matéria "${subject.name}" removida.`);
                          }}
                          aria-label={`Remover matéria ${subject.name}`}
                          className="p-1 text-light-on-surface-variant/70 hover:text-light-error transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      )}
                    </div>
                  </header>
                )}

                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      isComplete ? 'bg-success' : colorStyle.bar
                    }`}
                    style={{width: `${pct}%`}}
                  />
                </div>

                <ul className="flex flex-col gap-1.5">
                  {subject.topics.map((topic) => (
                    <li
                      key={topic.id}
                      className="flex items-center justify-between gap-2 py-1.5 border-t border-light-outline-variant"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-body-md min-w-0 truncate ${
                            topic.status === 'done'
                              ? 'line-through text-light-on-surface-variant'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {topic.name}
                        </span>
                        {topic.difficulty === 'dificil' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-light-tertiary-container text-light-on-tertiary-container shrink-0">
                            Difícil
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onScheduleTopicToday(subject.id, subject.name, topic.name)
                          }
                          title="Adicionar ao cronograma de hoje"
                          aria-label={`Agendar ${topic.name} para hoje`}
                          className="p-1 rounded-md text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            today
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onCycleTopicStatus(subject.id, topic.id)}
                          title="Clique para alterar o status (+20 XP ao concluir)"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label-sm cursor-pointer transition-opacity hover:opacity-85 whitespace-nowrap ${getTopicBadgeStyle(
                            topic.status
                          )}`}
                        >
                          <span>{statusLabelPt(topic.status)}</span>
                        </button>
                        {subject.topics.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteTopic(subject.id, topic.id)}
                            aria-label={`Remover conteúdo ${topic.name}`}
                            className="p-1 rounded-md text-light-on-surface-variant/60 hover:text-light-error cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              close
                            </span>
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {addingTopicFor === subject.id ? (
                  <form
                    onSubmit={(e) => handleAddTopicSubmit(e, subject.id)}
                    className="pt-2 border-t border-light-outline-variant flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newTopicText}
                        onChange={(e) => setNewTopicText(e.target.value)}
                        placeholder="Nome do novo conteúdo..."
                        className="flex-1 rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                        autoFocus
                        required
                      />
                      <select
                        value={newTopicDifficulty}
                        onChange={(e) => setNewTopicDifficulty(e.target.value as TopicDifficulty)}
                        aria-label="Dificuldade"
                        className="rounded-md border border-light-outline-variant bg-light-surface px-2 py-1.5 font-label-sm text-light-on-surface"
                      >
                        <option value="facil">Fácil</option>
                        <option value="medio">Médio</option>
                        <option value="dificil">Difícil</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAddingTopicFor(null);
                          setNewTopicText('');
                        }}
                        className="px-2.5 py-1 rounded-md text-light-on-surface-variant font-label-sm hover:bg-light-surface-container cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-md bg-light-primary text-light-on-primary font-label-sm cursor-pointer"
                      >
                        Salvar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingTopicFor(subject.id);
                        setNewTopicText('');
                      }}
                      className="inline-flex items-center gap-1 font-label-md text-light-primary hover:underline cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        add
                      </span>
                      <span>Adicionar conteúdo</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Importação de Planilha */}
      <section className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-title-md text-light-on-surface">Importar cronograma</h3>
          <p className="font-body-sm text-light-on-surface-variant">
            Traga matérias do Excel ou Google Planilhas (.csv).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setImportModalOpen(true)}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-light-secondary-container text-light-on-secondary-container font-label-md hover:bg-light-surface-variant transition-colors cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            upload_file
          </span>
          <span>Importar</span>
        </button>
      </section>

      {/* Modal de Importação CSV */}
      {importModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-lg rounded-t-xl sm:rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="import-dialog-title" className="font-title-lg text-light-on-surface">
                Importar planilha (.csv)
              </h2>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                aria-label="Fechar modal"
                className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            <p className="font-body-sm text-light-on-surface-variant">
              Envie um arquivo CSV exportado do Excel ou Google Planilhas com as colunas{' '}
              <strong>Matéria;Conteúdo;Status</strong> ou cole o texto abaixo.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-light-secondary-container text-light-on-secondary-container font-label-md hover:bg-light-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">attach_file</span>
                <span>Escolher arquivo CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setCsvDraft(SAMPLE_CSV)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant font-label-md text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                <span>Preencher exemplo</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md font-label-md text-light-primary hover:underline cursor-pointer"
              >
                <span>Baixar modelo</span>
              </button>
            </div>

            <textarea
              rows={5}
              value={csvDraft}
              onChange={(e) => setCsvDraft(e.target.value)}
              placeholder={`Matéria;Conteúdo;Status\nBiologia;Citologia;Preciso concluir`}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface p-3 font-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 rounded-md font-label-md text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={!csvDraft.trim()}
                className="px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label-md hover:bg-light-primary-container disabled:opacity-50 cursor-pointer"
              >
                Importar matérias
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function getTopicBadgeStyle(status: StudyStatus): string {
  if (status === 'done') return 'bg-success-container text-on-success-container';
  if (status === 'pending') return 'bg-warning-container text-on-warning-container';
  return 'bg-info-container text-on-info-container';
}
