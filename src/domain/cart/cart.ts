import type {UserCartItem} from "../../types/domain/user.type.ts";

export const getEventCartQty = (cart: UserCartItem[], eventIds: string[]): number => {
    return cart?.find(item => eventIds.includes(item.event.id))?.quantity ?? 0;
}

export const isEventInCart = (cart: UserCartItem[], eventId: string): boolean => {
    const cartItem = cart?.filter((item: UserCartItem) => item.event.id === eventId)
    if (cartItem && cartItem.length > 0) {
        return true
    }

    return false
}