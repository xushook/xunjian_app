/// HTML5+ 运行时类型补充
interface PlusIoDirectoryEntry {
  getDirectory: (
    path: string,
    options: { create?: boolean },
    success: (entry: PlusIoDirectoryEntry) => void,
    fail: (err: unknown) => void,
  ) => void;
}

interface PlusIoFileEntry {
  copyTo: (
    parent: PlusIoDirectoryEntry,
    name: string,
    success: (entry: PlusIoFileEntry) => void,
    fail: (err: unknown) => void,
  ) => void;
  toLocalURL: () => string;
}

declare const plus: {
  io: {
    resolveLocalFileSystemURL: (
      url: string,
      success: (entry: PlusIoFileEntry & PlusIoDirectoryEntry) => void,
      fail: (err: unknown) => void,
    ) => void;
  };
  share: {
    sendWithSystem: (
      msg: { type: string; content: string },
      success: () => void,
      fail: () => void,
    ) => void;
  };
  runtime: {
    openURL: (url: string) => void;
  };
  android: {
    runtimeMainActivity: () => PlusAndroidInstanceObject;
    importClass: (name: string) => PlusAndroidClassObject;
  };
};

interface PlusAndroidClassObject {
  ACTION_APPLICATION_DETAILS_SETTINGS: string;
  fromParts: (scheme: string, pkg: string, flags: null) => unknown;
}

interface PlusAndroidInstanceObject {
  setAction: (action: string) => void;
  setData: (uri: unknown) => void;
  getPackageName: () => string;
  startActivity: (intent: PlusAndroidInstanceObject) => void;
}

export {};
