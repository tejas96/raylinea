import {
  type NavigationAction,
  StackActions,
  useNavigation,
  usePreventRemove,
  useRoute,
} from '@react-navigation/native';
import { useRef, useState } from 'react';

/**
 * The studio's way out on the phone while its page holds unsent work: the
 * iPhone's swipe-back is held and handed to the page, whose leave ask — the web's own — says
 * `leave` only on the person's choice. Then the held way out goes on; the studio's own way back
 * (`back`) leaves once the page has asked. A way out taken from a page over the studio (Site
 * details' back, its way to the lead) would ask out of sight: the studio comes to the front first,
 * and its own way back leaves once the person chose.
 */
export function useStudioLeave(back: () => void) {
  const navigation = useNavigation();
  const route = useRoute();
  const [unsent, setUnsent] = useState(false);
  const [leaveAsks, setLeaveAsks] = useState(0);
  const held = useRef<NavigationAction | null>(null);
  const chosen = useRef(false);
  usePreventRemove(unsent, ({ data }) => {
    if (chosen.current) {
      navigation.dispatch(data.action);
      return;
    }
    if (navigation.isFocused()) held.current = data.action;
    else {
      // The page over it goes; the held way out, made from that page, goes with it.
      held.current = null;
      navigation.dispatch(StackActions.popTo(route.name, route.params));
    }
    setLeaveAsks((asks) => asks + 1);
  });
  const leave = () => {
    // The page asked first, when it had anything to ask: the way out goes on.
    chosen.current = true;
    const action = held.current;
    held.current = null;
    if (action === null) back();
    else navigation.dispatch(action);
  };
  return { leave, onUnsent: setUnsent, leaveAsks };
}
